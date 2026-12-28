import * as Tone from 'tone'
import { audioProbe } from '../nodes/audioProbe.js'

/** Overall health state of the live Web Audio output. */
export type AudioHealthState = 'ok' | 'warn' | 'dropout'

/** Specific audio health anomaly or recovery event emitted by `createAudioMonitor`. */
export type AudioHealthEventKind =
  | 'nan-poison'
  | 'clock-frozen'
  | 'silent-dropout'
  | 'context-suspended'
  | 'context-interrupted'
  | 'node-budget-high'
  | 'audio-error'
  | 'recovered'

export interface AudioHealthEvent {
  readonly kind: AudioHealthEventKind
  readonly at: string
  readonly message: string
  readonly state: AudioHealthState
  readonly peakDb: number
  readonly activeNodes: number
  readonly contextState: string
  readonly contextTime: number
  readonly contextTimeAdvancing: boolean
  readonly destinationMuted: boolean
  readonly destinationVolumeDb: number
  readonly source?: string | undefined
  readonly error?: string | undefined
}

export interface AudioHealthSnapshot {
  readonly state: AudioHealthState
  readonly running: boolean
  readonly expectingAudio: boolean
  readonly contextState: string
  readonly contextTime: number
  readonly contextTimeAdvancing: boolean
  readonly destinationMuted: boolean
  readonly destinationVolumeDb: number
  readonly peak: number
  readonly peakDb: number
  readonly hasNan: boolean
  readonly silentMs: number
  readonly activeNodes: number
  readonly createdNodes: number
  readonly disposedNodes: number
  readonly lastEvent?: AudioHealthEvent | undefined
}

export interface AudioMonitorOptions {
  /** Polling interval in milliseconds. Default `500`. */
  readonly pollMs?: number | undefined
  /** Consecutive silent milliseconds while expecting audio before emitting `'silent-dropout'`. Default `3000`. */
  readonly silentDropoutMs?: number | undefined
  /** Active node threshold before emitting `'node-budget-high'`. Default `500`. */
  readonly maxActiveNodes?: number | undefined
  /** Attempt a safe `context.resume()` when browser suspends/interrupts while expecting audio. Default `false`. */
  readonly autoResume?: boolean | undefined
  /** Initial `expectingAudio` flag. Default `false`. */
  readonly expectingAudio?: boolean | undefined
  /** Optional custom destination tap (defaults to `Tone.getDestination()`). */
  readonly destination?:
    | {
        connect: (target: AudioNode) => unknown
        disconnect?: (target?: AudioNode) => unknown
        mute?: boolean | undefined
        volume?: { value: number } | undefined
      }
    | undefined
  /** Optional custom Web Audio context (defaults to `Tone.getContext().rawContext`). */
  readonly context?: BaseAudioContext | undefined
  /** Attach monitor to `window.__toneAudioMonitor` when `window` exists. Default `true`. */
  readonly attachGlobal?: boolean | undefined
}

export interface AudioMonitor {
  /** Attach the read-only analyser tap and start polling. */
  readonly start: () => void
  /** Pause polling and detach `statechange` listener without disposing the analyser. */
  readonly stop: () => void
  /** Stop polling, disconnect the analyser, and clean up all listeners. */
  readonly dispose: () => void
  /** Inform the monitor whether audio output is expected right now. */
  readonly setExpectingAudio: (on: boolean) => void
  /** Report an external Web Audio exception to subscribers. */
  readonly reportError: (source: string, error: unknown) => void
  /** Run one immediate health check and return the updated snapshot. */
  readonly poll: () => AudioHealthSnapshot
  /** Return the latest health snapshot. */
  readonly snapshot: () => AudioHealthSnapshot
  /** Subscribe to health events; returns an unsubscribe function. */
  readonly onEvent: (cb: (event: AudioHealthEvent) => void) => () => void
}

const DEFAULT_POLL_MS = 500
const DEFAULT_SILENT_DROPOUT_MS = 3000
const DEFAULT_MAX_ACTIVE_NODES = 500
const SILENCE_THRESHOLD = 1e-5
const RESUME_COOLDOWN_MS = 2000
const CLOCK_KICK_COOLDOWN_MS = 10_000
const FROZEN_POLL_THRESHOLD = 2

function peakToDb(peak: number): number {
  if (!Number.isFinite(peak) || peak <= 0) return -Infinity
  return 20 * Math.log10(peak)
}

function getWindowMonitorHost():
  | { __toneAudioMonitor?: AudioMonitor | undefined }
  | undefined {
  if (typeof window === 'undefined') return undefined
  return window as unknown as { __toneAudioMonitor?: AudioMonitor | undefined }
}

/**
 * Lightweight, read-only master audio health watchdog.
 *
 * Attaches an `AnalyserNode` (`fftSize: 256`) to `Tone.Destination` without
 * modifying the audio path, polls on a `500ms` timer, and reports NaN poison,
 * silent dropouts, browser `AudioContext` suspensions, node-budget spikes, and
 * external audio errors.
 */
export function createAudioMonitor(
  options: AudioMonitorOptions = {}
): AudioMonitor {
  const pollMs = Math.max(50, options.pollMs ?? DEFAULT_POLL_MS)
  const silentDropoutMs = Math.max(
    pollMs,
    options.silentDropoutMs ?? DEFAULT_SILENT_DROPOUT_MS
  )
  const maxActiveNodes = Math.max(
    1,
    options.maxActiveNodes ?? DEFAULT_MAX_ACTIVE_NODES
  )
  const autoResume = options.autoResume ?? false
  const attachGlobal = options.attachGlobal ?? true

  const listeners = new Set<(event: AudioHealthEvent) => void>()

  let running = false
  let disposed = false
  let expectingAudio = options.expectingAudio ?? false
  let timer: ReturnType<typeof setInterval> | undefined
  let analyser: AnalyserNode | undefined
  let buffer: Float32Array<ArrayBuffer> | undefined
  let hookedContext: BaseAudioContext | undefined
  let connectedDestination:
    | {
        connect: (target: AudioNode) => unknown
        disconnect?: (target?: AudioNode) => unknown
      }
    | undefined

  let state: AudioHealthState = 'ok'
  let peak = 0
  let peakDb = -Infinity
  let hasNan = false
  let silentMs = 0
  let contextTime = 0
  let contextTimeAdvancing = true
  let lastContextTime: number | undefined
  let frozenPolls = 0
  let destinationMuted = false
  let destinationVolumeDb = 0
  let lastEvent: AudioHealthEvent | undefined
  let lastAlertKind: AudioHealthEventKind | undefined
  let lastResumeAttemptAt = 0
  let lastClockKickAt = 0

  const resolveContext = (): BaseAudioContext | undefined => {
    if (options.context !== undefined) return options.context
    try {
      return Tone.getContext().rawContext as BaseAudioContext
    } catch {
      return undefined
    }
  }

  const readDestinationState = () => {
    try {
      const dest =
        options.destination ??
        (Tone.getDestination() as unknown as {
          mute?: boolean | undefined
          volume?: { value: number } | undefined
        })
      destinationMuted = Boolean(dest.mute)
      const vol = dest.volume?.value
      destinationVolumeDb = typeof vol === 'number' ? vol : 0
    } catch {
      // Ignore headless/uninitialized destination reads.
    }
  }

  const getContextState = (): string => resolveContext()?.state ?? 'unknown'

  const emit = (
    kind: AudioHealthEventKind,
    nextState: AudioHealthState,
    message: string,
    extra?: { source?: string; error?: string }
  ): AudioHealthEvent => {
    state = nextState
    const event: AudioHealthEvent = {
      kind,
      at: new Date().toISOString(),
      message,
      state: nextState,
      peakDb,
      activeNodes: audioProbe.activeNodes,
      contextState: getContextState(),
      contextTime,
      contextTimeAdvancing,
      destinationMuted,
      destinationVolumeDb,
      ...(extra?.source !== undefined && { source: extra.source }),
      ...(extra?.error !== undefined && { error: extra.error }),
    }
    lastEvent = event
    for (const cb of listeners) {
      try {
        cb(event)
      } catch {
        // Monitor listeners must never break audio playback or polling.
      }
    }
    return event
  }

  const maybeKickFrozenClock = (ctx: BaseAudioContext | undefined) => {
    if (!autoResume || ctx === undefined) return
    if (
      !('suspend' in ctx) ||
      typeof ctx.suspend !== 'function' ||
      !('resume' in ctx) ||
      typeof ctx.resume !== 'function'
    ) {
      return
    }
    const now = Date.now()
    if (now - lastClockKickAt < CLOCK_KICK_COOLDOWN_MS) return
    lastClockKickAt = now
    try {
      const audioCtx = ctx as AudioContext
      void audioCtx
        .suspend()
        .then(() => audioCtx.resume())
        .catch(() => {
          // Ignore browser kick errors.
        })
    } catch {
      // Ignore synchronous kick errors.
    }
  }

  const maybeAutoResume = (ctx: BaseAudioContext | undefined) => {
    if (!autoResume || !expectingAudio || ctx === undefined) return
    if (!('resume' in ctx) || typeof ctx.resume !== 'function') return
    const now = Date.now()
    if (now - lastResumeAttemptAt < RESUME_COOLDOWN_MS) return
    lastResumeAttemptAt = now
    try {
      void (ctx as AudioContext).resume().catch(() => {
        // Ignore browser autoplay rejection.
      })
    } catch {
      // Ignore synchronous resume errors.
    }
  }

  const handleStateChange = () => {
    const ctx = resolveContext()
    const ctxState = ctx?.state ?? 'unknown'
    if (ctxState === 'suspended') {
      if (lastAlertKind !== 'context-suspended') {
        lastAlertKind = 'context-suspended'
        emit('context-suspended', 'warn', 'AudioContext suspended by browser')
      }
      maybeAutoResume(ctx)
    } else if ((ctxState as string) === 'interrupted') {
      if (lastAlertKind !== 'context-interrupted') {
        lastAlertKind = 'context-interrupted'
        emit(
          'context-interrupted',
          'warn',
          'AudioContext interrupted by browser'
        )
      }
      maybeAutoResume(ctx)
    } else if (
      ctxState === 'running' &&
      (lastAlertKind === 'context-suspended' ||
        lastAlertKind === 'context-interrupted')
    ) {
      lastAlertKind = undefined
      emit('recovered', 'ok', 'AudioContext resumed running')
    }
  }

  const ensureAnalyser = () => {
    if (analyser !== undefined) return
    const ctx = resolveContext()
    if (ctx === undefined || typeof ctx.createAnalyser !== 'function') return
    try {
      const node = ctx.createAnalyser()
      node.fftSize = 256
      const dest =
        options.destination ??
        (Tone.getDestination() as unknown as {
          connect: (target: AudioNode) => unknown
          disconnect?: (target?: AudioNode) => unknown
        })
      dest.connect(node)
      analyser = node
      buffer = new Float32Array(new ArrayBuffer(node.fftSize * 4))
      connectedDestination = dest
    } catch {
      // Headless or offline contexts without destination tap support.
    }
  }

  const detachContextListener = () => {
    if (hookedContext === undefined) return
    try {
      hookedContext.removeEventListener('statechange', handleStateChange)
    } catch {
      // Ignore cleanup errors.
    }
    hookedContext = undefined
  }

  const buildSnapshot = (): AudioHealthSnapshot => ({
    state,
    running,
    expectingAudio,
    contextState: getContextState(),
    contextTime,
    contextTimeAdvancing,
    destinationMuted,
    destinationVolumeDb,
    peak,
    peakDb,
    hasNan,
    silentMs,
    activeNodes: audioProbe.activeNodes,
    createdNodes: audioProbe.createdNodes,
    disposedNodes: audioProbe.disposedNodes,
    ...(lastEvent !== undefined && { lastEvent }),
  })

  const poll = (): AudioHealthSnapshot => {
    if (disposed) return buildSnapshot()
    ensureAnalyser()
    readDestinationState()

    const ctx = resolveContext()
    const ctxState = ctx?.state ?? 'unknown'
    const ct =
      ctx !== undefined && typeof ctx.currentTime === 'number'
        ? ctx.currentTime
        : 0
    contextTime = ct
    contextTimeAdvancing =
      lastContextTime !== undefined ? ct > lastContextTime : true
    lastContextTime = ct

    if (ctxState === 'running' && !contextTimeAdvancing) {
      frozenPolls += 1
    } else {
      frozenPolls = 0
    }

    if (analyser !== undefined && buffer !== undefined) {
      analyser.getFloatTimeDomainData(buffer)
      let maxSample = 0
      let foundNan = false
      for (const sample of buffer) {
        if (!Number.isFinite(sample)) {
          foundNan = true
          break
        }
        const abs = Math.abs(sample)
        if (abs > maxSample) maxSample = abs
      }
      hasNan = foundNan
      peak = foundNan ? Number.NaN : maxSample
      peakDb = foundNan ? Number.NaN : peakToDb(maxSample)
    }

    if (hasNan) {
      silentMs = 0
      if (lastAlertKind !== 'nan-poison') {
        lastAlertKind = 'nan-poison'
        emit(
          'nan-poison',
          'dropout',
          'Non-finite (NaN/Infinity) sample detected on master output'
        )
      }
      return buildSnapshot()
    }

    if (ctxState === 'suspended' || (ctxState as string) === 'interrupted') {
      silentMs = 0
      handleStateChange()
      return buildSnapshot()
    }

    if (ctxState === 'running' && frozenPolls >= FROZEN_POLL_THRESHOLD) {
      if (lastAlertKind !== 'clock-frozen') {
        lastAlertKind = 'clock-frozen'
        emit(
          'clock-frozen',
          'dropout',
          `AudioContext.currentTime stalled at ${ct.toFixed(2)}s for ${frozenPolls * pollMs}ms`
        )
      }
      maybeKickFrozenClock(ctx)
      return buildSnapshot()
    }

    if (ctxState === 'running' && expectingAudio && peak < SILENCE_THRESHOLD) {
      silentMs += pollMs
      if (silentMs >= silentDropoutMs && lastAlertKind !== 'silent-dropout') {
        lastAlertKind = 'silent-dropout'
        emit(
          'silent-dropout',
          'dropout',
          `Master output silent (< -100 dB) for ${silentMs}ms while expecting audio`
        )
      }
      return buildSnapshot()
    }

    silentMs = 0

    if (audioProbe.activeNodes > maxActiveNodes) {
      if (lastAlertKind !== 'node-budget-high') {
        lastAlertKind = 'node-budget-high'
        emit(
          'node-budget-high',
          'warn',
          `Active audio nodes (${audioProbe.activeNodes}) exceeded budget (${maxActiveNodes})`
        )
      }
      return buildSnapshot()
    }

    if (state !== 'ok') {
      lastAlertKind = undefined
      emit('recovered', 'ok', 'Master audio output healthy')
    } else {
      state = 'ok'
    }
    return buildSnapshot()
  }

  const monitor: AudioMonitor = {
    start() {
      if (disposed || running) return
      running = true
      ensureAnalyser()
      const ctx = resolveContext()
      if (ctx !== undefined && typeof ctx.addEventListener === 'function') {
        hookedContext = ctx
        ctx.addEventListener('statechange', handleStateChange)
      }
      timer = setInterval(poll, pollMs)
    },

    stop() {
      if (!running) return
      running = false
      if (timer !== undefined) {
        clearInterval(timer)
        timer = undefined
      }
      detachContextListener()
      silentMs = 0
    },

    dispose() {
      if (disposed) return
      monitor.stop()
      disposed = true
      if (analyser !== undefined) {
        try {
          connectedDestination?.disconnect?.(analyser)
        } catch {
          // Ignore disconnect errors on torn-down contexts.
        }
        try {
          analyser.disconnect()
        } catch {
          // Ignore disconnect errors.
        }
        analyser = undefined
        buffer = undefined
        connectedDestination = undefined
      }
      listeners.clear()
      const host = getWindowMonitorHost()
      if (
        attachGlobal &&
        host !== undefined &&
        host.__toneAudioMonitor === monitor
      ) {
        host.__toneAudioMonitor = undefined
      }
    },

    setExpectingAudio(on) {
      expectingAudio = on
      if (!on) silentMs = 0
    },

    reportError(source, error) {
      if (disposed) return
      const message = error instanceof Error ? error.message : String(error)
      lastAlertKind = 'audio-error'
      emit('audio-error', 'warn', `${source}: ${message}`, {
        source,
        error: message,
      })
    },

    poll,
    snapshot: buildSnapshot,

    onEvent(cb) {
      listeners.add(cb)
      return () => {
        listeners.delete(cb)
      }
    },
  }

  const host = getWindowMonitorHost()
  if (attachGlobal && host !== undefined) {
    host.__toneAudioMonitor = monitor
  }

  return monitor
}
