import {
  type AudioHealthSnapshot,
  createHealthLogger,
} from '@heygrady/tone-core'
import type { Midi } from '@heygrady/tone-midi'
import type { DeckMixerSnapshot } from '@heygrady/tone-mixer'
import {
  prepareWasmSynthEngine,
  type WasmSynthFactory,
} from '@heygrady/tone-rack-wasm'
import wasmUrl from '@heygrady/tone-rack-wasm/wasm/tone_synth.wasm?url'
import type { MixSpotlight, Rig, SoundMoods } from '@heygrady/tone-session'
import { type DjSnapshot as EngineSnapshot } from '@heygrady/tone-session/dj'
import {
  type DjController,
  DjSoundtrack,
  type SoundtrackStatus,
  type SynthInstrumentFactory,
} from '@heygrady/tone-session/soundtrack'
import type { BarInspection } from '@heygrady/tone-song'
import type { JSX } from '@solidjs/web'
import {
  createEffect,
  createMemo,
  createSignal,
  onCleanup,
  onSettled,
  Show,
  untrack,
} from 'solid-js'
import * as Tone from 'tone'
import workletUrl from '../audio/tone-synth.worklet.ts?worker&url'
import { useAudioUnlock } from '../shared/useAudioUnlock.js'
import './dj.css'
import { ConsoleStrip } from './ConsoleStrip.js'
import { DawRack } from './DawRack.js'
import {
  buildTelemetryEvent,
  type DjSnapshot,
  type DjStationId,
  type DjTelemetryEvent,
  type DjTelemetryTag,
  getRig,
  loadTelemetryEvents,
  saveTelemetryEvent,
  toUiSnapshot,
} from './djAdapter.js'
import {
  readInitialDjState,
  saveDjSessionState,
  syncDjUrl,
} from './djSessionState.js'
import { SignalFlow } from './SignalFlow.js'
import {
  type DjEngineMode,
  type DjVisualSync,
  TransportBar,
} from './TransportBar.js'

const LED_DECAY_MS = 160
const SYNTH_NOTE_DECAY_MS = 4000
const DRUM_NOTE_DECAY_MS = 160
const RIG_CROSSFADE_S = 1.5
const CLOCK_RUN_UP_S = 0.05
const SOUNDTRACK_LOOKAHEAD_S = 0.3

/**
 * Default infinite synthwave DJ Radio and live Signal-Flow Patchbay view,
 * wrapping `<DjSoundtrack>` directly for atomic ActiveDeck handoffs, native
 * `<Channel solo>` Mute/Solo, and event-driven AudioHealth snapshots.
 */
export function DjPlayer(): JSX.Element {
  const initial = readInitialDjState()
  const [playing, setPlaying] = createSignal(initial.playing)
  const [volume, setVolume] = createSignal(initial.volume)
  const [stationId, setStationId] = createSignal<DjStationId>(initial.station)
  const [barsPerTrack, setBarsPerTrack] = createSignal<number>(initial.bars)
  const [variableLength, setVariableLength] = createSignal<boolean>(
    initial.variableLength
  )
  const [snapshot, setSnapshot] = createSignal<DjSnapshot | undefined>(
    undefined
  )
  let djController: DjController | undefined

  const [telemetry, setTelemetry] = createSignal<readonly DjTelemetryEvent[]>(
    loadTelemetryEvents()
  )
  const [activeParts, setActiveParts] = createSignal<ReadonlySet<string>>(
    new Set()
  )
  // Per-part note signals so a hit on one part (e.g. drums) never re-runs
  // keyboard or pad reactivity on any other instrument.
  const partNoteSignals = new Map<
    string,
    {
      readonly get: () => ReadonlySet<number>
      readonly set: (
        updater: (prev: ReadonlySet<number>) => ReadonlySet<number>
      ) => void
    }
  >()
  const getPartNoteSignal = (part: string) => {
    let entry = partNoteSignals.get(part)
    if (entry === undefined) {
      const [get, set] = createSignal<ReadonlySet<number>>(new Set())
      entry = { get, set }
      partNoteSignals.set(part, entry)
    }
    return entry
  }
  const readPartNotes = (part: string): ReadonlySet<number> =>
    getPartNoteSignal(part).get()
  const [activePlan, setActivePlan] = createSignal<BarInspection | undefined>(
    undefined
  )
  const [spotlight, setSpotlight] = createSignal<MixSpotlight | undefined>(
    undefined
  )
  const [activeStep, setActiveStep] = createSignal<number>(-1)
  const [playheadBar, setPlayheadBar] = createSignal<number | undefined>(
    undefined
  )
  const [mutedParts, setMutedParts] = createSignal<ReadonlySet<string>>(
    new Set(initial.mutedParts)
  )
  const [soloPart, setSoloPart] = createSignal<string | null>(initial.soloPart)
  const [liveRig, setLiveRig] = createSignal<Rig | undefined>(undefined)
  const [liveMoods, setLiveMoods] = createSignal<SoundMoods | undefined>(
    undefined
  )
  const [healthSnapshot, setHealthSnapshot] = createSignal<
    AudioHealthSnapshot | undefined
  >(undefined)
  const [engineMode, setEngineMode] = createSignal<DjEngineMode>(
    initial.engineMode
  )
  const [visualSync, setVisualSync] = createSignal<DjVisualSync>(
    initial.visualSync
  )
  const [wasmFactory, setWasmFactory] = createSignal<
    SynthInstrumentFactory | undefined
  >(undefined)
  const [wasmStatus, setWasmStatus] = createSignal<
    'idle' | 'loading' | 'ready' | 'unavailable'
  >('idle')
  const [audioContextState, setAudioContextState] = createSignal<
    AudioContextState | 'unknown'
  >('unknown')
  const [reconnecting, setReconnecting] = createSignal(false)
  const [deckMixerSnapshot, setDeckMixerSnapshot] = createSignal<
    DeckMixerSnapshot | undefined
  >(undefined)

  const persistCurrentState = () => {
    const snap = untrack(snapshot)
    saveDjSessionState({
      playing: untrack(playing),
      station: snap?.station.id ?? untrack(stationId),
      seed: initial.seed,
      bars: snap?.barsPerTrack ?? untrack(barsPerTrack),
      variableLength: untrack(variableLength),
      track: snap?.current.index ?? initial.track,
      drift: snap?.autoRotate.enabled ?? initial.drift,
      volume: untrack(volume),
      engineMode: untrack(engineMode),
      visualSync: untrack(visualSync),
      mutedParts: [...untrack(mutedParts)],
      soloPart: untrack(soloPart),
    })
  }

  let wasmBootPromise: Promise<void> | undefined
  const ensureWasmEngine = () => {
    if (wasmFactory() !== undefined || wasmStatus() === 'unavailable') return
    if (wasmBootPromise !== undefined) return
    setWasmStatus('loading')
    wasmBootPromise = prepareWasmSynthEngine({
      workletUrl,
      wasmUrl,
    })
      .then((factory: WasmSynthFactory | undefined) => {
        if (factory === undefined) {
          setWasmStatus('unavailable')
          return
        }
        const adapted: SynthInstrumentFactory = (profile, name) =>
          factory(profile, name) as ReturnType<SynthInstrumentFactory>
        setWasmFactory(() => adapted)
        setWasmStatus('ready')
      })
      .catch(() => {
        setWasmStatus('unavailable')
      })
      .finally(() => {
        wasmBootPromise = undefined
      })
  }

  const refreshAudioState = () => {
    try {
      const raw = Tone.getContext().rawContext as AudioContext
      if (typeof raw?.state === 'string') {
        setAudioContextState(raw.state)
      }
    } catch {
      // Ignore if AudioContext is unavailable.
    }
  }

  const startAudio = useAudioUnlock({
    onUnlock: () => {
      refreshAudioState()
      if (engineMode() === 'wasm') ensureWasmEngine()
    },
    onToggleSpace: () => setPlaying((on) => !on),
  })

  const resumeAudio = () => {
    if (engineMode() === 'wasm') ensureWasmEngine()
    void startAudio().then(refreshAudioState)
  }

  // Persist DJ session only when transport/track/mix preferences actually change
  // (avoiding per-bar sessionStorage writes while playing).
  const persistedSessionKey = createMemo(() => {
    const snap = snapshot()
    return JSON.stringify({
      playing: playing(),
      station: snap?.station.id ?? stationId(),
      seed: initial.seed,
      bars: snap?.barsPerTrack ?? barsPerTrack(),
      variableLength: variableLength(),
      track: snap?.current.index ?? initial.track,
      drift: snap?.autoRotate.enabled ?? initial.drift,
      volume: volume(),
      engineMode: engineMode(),
      visualSync: visualSync(),
      mutedParts: [...mutedParts()].toSorted(),
      soloPart: soloPart(),
    })
  })
  createEffect(
    () => persistedSessionKey(),
    () => {
      const snap = untrack(snapshot)
      if (snap !== undefined) {
        maybeSyncUrl(snap)
      }
      persistCurrentState()
    }
  )

  // Eagerly boot WASM whenever playback is active in WASM mode (including on
  // reload auto-resume) so we never flash Web Audio fallback first.
  const shouldBootWasm = createMemo(() => playing() && engineMode() === 'wasm')
  createEffect(
    () => shouldBootWasm(),
    (needed) => {
      if (needed) ensureWasmEngine()
    }
  )

  onSettled(() => {
    refreshAudioState()
    let rawCtx: AudioContext | undefined
    const onStateChange = () => refreshAudioState()
    try {
      rawCtx = Tone.getContext().rawContext as AudioContext
      rawCtx.addEventListener('statechange', onStateChange)
    } catch {
      rawCtx = undefined
    }

    const onUnload = () => persistCurrentState()
    const onVisibility = () => {
      refreshAudioState()
      if (!document.hidden && untrack(playing)) {
        void startAudio().then(refreshAudioState)
      }
    }
    window.addEventListener('beforeunload', onUnload)
    window.addEventListener('pagehide', onUnload)
    document.addEventListener('visibilitychange', onVisibility)

    const hot = import.meta.hot
    const onBeforeReload = () => {
      persistCurrentState()
      setReconnecting(true)
    }
    const onWsDisconnect = () => {
      persistCurrentState()
      setReconnecting(true)
    }
    const onWsConnect = () => {
      setReconnecting(false)
    }
    if (hot !== undefined) {
      hot.dispose(persistCurrentState)
      hot.on('vite:beforeFullReload', onBeforeReload)
      hot.on('vite:ws:disconnect', onWsDisconnect)
      hot.on('vite:ws:connect', onWsConnect)
    }

    let retryTimer: ReturnType<typeof setTimeout> | undefined
    if (initial.playing) {
      if (untrack(engineMode) === 'wasm') ensureWasmEngine()
      void startAudio().then(refreshAudioState)
      retryTimer = setTimeout(() => {
        retryTimer = undefined
        refreshAudioState()
        if (untrack(playing) && untrack(audioContextState) !== 'running') {
          void startAudio().then(refreshAudioState)
        }
      }, 180)
    }

    return () => {
      if (retryTimer !== undefined) clearTimeout(retryTimer)
      rawCtx?.removeEventListener('statechange', onStateChange)
      window.removeEventListener('beforeunload', onUnload)
      window.removeEventListener('pagehide', onUnload)
      document.removeEventListener('visibilitychange', onVisibility)
      if (hot !== undefined) {
        hot.off('vite:beforeFullReload', onBeforeReload)
        hot.off('vite:ws:disconnect', onWsDisconnect)
        hot.off('vite:ws:connect', onWsConnect)
      }
    }
  })

  const activeSynthFactory = createMemo<SynthInstrumentFactory | undefined>(
    () => (engineMode() === 'wasm' ? wasmFactory() : undefined)
  )

  const soundtrackPlaying = createMemo(() => {
    if (!playing()) return false
    if (engineMode() === 'wasm' && wasmStatus() === 'loading') return false
    return true
  })

  const needsAudioGesture = createMemo(
    () => playing() && audioContextState() === 'suspended'
  )

  let lastSyncedTrack = -1
  let lastSyncedStation: DjStationId | undefined
  let lastSyncedBars = -1
  let lastSyncedVariableLength: boolean | undefined
  let lastSyncedDrift: boolean | undefined
  let lastSyncedMute = ''
  let lastSyncedSolo: string | null | undefined

  const maybeSyncUrl = (snap: DjSnapshot) => {
    const varLen = untrack(variableLength)
    const muted = [...untrack(mutedParts)].toSorted()
    const muteKey = muted.join(',')
    const solo = untrack(soloPart)
    if (
      snap.current.index === lastSyncedTrack &&
      snap.station.id === lastSyncedStation &&
      snap.barsPerTrack === lastSyncedBars &&
      varLen === lastSyncedVariableLength &&
      snap.autoRotate.enabled === lastSyncedDrift &&
      muteKey === lastSyncedMute &&
      solo === lastSyncedSolo
    ) {
      return
    }
    lastSyncedTrack = snap.current.index
    lastSyncedStation = snap.station.id
    lastSyncedBars = snap.barsPerTrack
    lastSyncedVariableLength = varLen
    lastSyncedDrift = snap.autoRotate.enabled
    lastSyncedMute = muteKey
    lastSyncedSolo = solo
    syncDjUrl(
      snap.station.id,
      initial.seed,
      snap.current.index,
      snap.barsPerTrack,
      snap.autoRotate.enabled,
      {
        variableLength: varLen,
        mutedParts: muted,
        soloPart: solo,
      }
    )
  }

  const barAnchors: Array<{
    readonly bar: number
    readonly barInTrack: number
    readonly trackIndex: number
    readonly tempo: number
    readonly reportedAt: number
    readonly audibleAt: number
  }> = []
  let lastStatusBar = -1
  let planEpoch = 0
  let latestStatus: SoundtrackStatus | undefined

  const ledTimers = new Map<string, ReturnType<typeof setTimeout>>()
  const noteTimers = new Map<string, ReturnType<typeof setTimeout>>()
  const pendingPlanTimers = new Set<ReturnType<typeof setTimeout>>()
  const pendingActivityTimers = new Set<ReturnType<typeof setTimeout>>()

  const clearPendingPlanTimers = () => {
    for (const timer of pendingPlanTimers) clearTimeout(timer)
    pendingPlanTimers.clear()
  }

  const clearVisualActivity = () => {
    clearPendingPlanTimers()
    for (const timer of pendingActivityTimers) clearTimeout(timer)
    pendingActivityTimers.clear()
    for (const timer of ledTimers.values()) clearTimeout(timer)
    ledTimers.clear()
    for (const timer of noteTimers.values()) clearTimeout(timer)
    noteTimers.clear()
    setActiveParts((prev) => (prev.size === 0 ? prev : new Set<string>()))
    for (const entry of partNoteSignals.values()) {
      entry.set((prev) => (prev.size === 0 ? prev : new Set<number>()))
    }
  }

  onCleanup(clearVisualActivity)

  createEffect(
    () => soundtrackPlaying(),
    (isPlaying) => {
      if (!isPlaying) {
        clearVisualActivity()
        barAnchors.length = 0
        lastStatusBar = -1
        latestStatus = undefined
        planEpoch += 1
        setActiveStep(-1)
        setPlayheadBar(undefined)
        return
      }
      const tick = () => {
        if (barAnchors.length === 0) return
        const snap = untrack(snapshot)
        const nowAudio = Tone.getContext().currentTime
        const useAudioSync = untrack(visualSync) === 'audio'
        // Pick the latest bar whose target start time has arrived so
        // lookahead status ticks for bar N+1 never stall steps 14–15 of bar N
        // and barInTrack + sub-bar fraction always advance monotonically together.
        let activeIndex = 0
        let activeAnchor = barAnchors[0]
        for (let i = barAnchors.length - 1; i >= 0; i--) {
          const candidate = barAnchors[i]
          if (candidate === undefined) continue
          const startAt = useAudioSync
            ? candidate.audibleAt
            : candidate.reportedAt
          if (startAt <= nowAudio) {
            activeIndex = i
            activeAnchor = candidate
            break
          }
        }
        if (activeAnchor === undefined) return
        const anchorStart = useAudioSync
          ? activeAnchor.audibleAt
          : activeAnchor.reportedAt
        const nextAnchor = barAnchors[activeIndex + 1]
        let barDurationSec = (60 / Math.max(40, activeAnchor.tempo)) * 4
        if (
          nextAnchor !== undefined &&
          nextAnchor.bar === activeAnchor.bar + 1
        ) {
          const nextAnchorStart = useAudioSync
            ? nextAnchor.audibleAt
            : nextAnchor.reportedAt
          if (nextAnchorStart - anchorStart > 0) {
            barDurationSec = nextAnchorStart - anchorStart
          }
        }
        if (barDurationSec <= 0) return
        const elapsed = nowAudio - anchorStart
        if (elapsed >= 0) {
          // Clamp rather than modulo-wrap so a slight tempo glide or late tick
          // holds step 15 until the next bar anchor arrives instead of flashing 0.
          const frac = Math.min(0.999, Math.max(0, elapsed / barDurationSec))
          const step = Math.min(15, Math.floor(frac * 16))
          setActiveStep((prev) => (prev === step ? prev : step))
          if (
            snap === undefined ||
            activeAnchor.trackIndex === snap.current.index
          ) {
            const nextBar = activeAnchor.barInTrack + frac
            setPlayheadBar((prev) =>
              prev !== undefined && Math.abs(prev - nextBar) < 1e-4
                ? prev
                : nextBar
            )
          }
        }
      }
      tick()
      if (typeof requestAnimationFrame === 'function') {
        let rafId = 0
        let cancelled = false
        const loop = () => {
          if (cancelled) return
          tick()
          rafId = requestAnimationFrame(loop)
        }
        rafId = requestAnimationFrame(loop)
        onCleanup(() => {
          cancelled = true
          cancelAnimationFrame(rafId)
        })
      } else {
        const timer = setInterval(tick, 25)
        onCleanup(() => clearInterval(timer))
      }
    }
  )

  const applyStatusPlan = (status: SoundtrackStatus) => {
    if (status.plan !== undefined) {
      setActivePlan(status.plan)
    }
    setSpotlight(status.spotlight)
  }

  createEffect(
    () => visualSync(),
    (mode) => {
      clearPendingPlanTimers()
      planEpoch += 1
      if (mode === 'lookahead' && latestStatus !== undefined) {
        applyStatusPlan(latestStatus)
      }
    }
  )

  let latestSnapshot: DjSnapshot | undefined
  const handleEngineSnapshot = (engineSnap: EngineSnapshot) => {
    const uiSnap = toUiSnapshot(engineSnap)
    latestSnapshot = uiSnap
    setSnapshot(uiSnap)
    maybeSyncUrl(uiSnap)
  }

  const toggleMute = (part: string) => {
    const currentSolo = untrack(soloPart)
    if (currentSolo === part) {
      setSoloPart(null)
      setMutedParts((prev) => {
        const next = new Set(prev)
        next.add(part)
        return next
      })
      return
    }
    if (currentSolo !== null) {
      setSoloPart(null)
    }
    setMutedParts((prev) => {
      const next = new Set(prev)
      if (next.has(part)) next.delete(part)
      else next.add(part)
      return next
    })
  }
  const toggleSolo = (part: string) => {
    const currentSolo = untrack(soloPart)
    if (currentSolo === part) {
      setSoloPart(null)
      return
    }
    setMutedParts((prev) => {
      if (!prev.has(part)) return prev
      const next = new Set(prev)
      next.delete(part)
      return next
    })
    setSoloPart(part)
  }
  const resetMuteSolo = () => {
    setMutedParts(new Set<string>())
    setSoloPart(null)
  }

  const fallbackRig = createMemo(() => {
    const snap = snapshot()
    return getRig(snap?.current.rigId ?? 'nightdrive')
  })
  const displayRig = createMemo(() => liveRig() ?? fallbackRig())
  const fallbackMoods = createMemo<SoundMoods>(() => {
    const snap = snapshot()
    const stage = snap?.station.arc[snap.current.arcStageIndex]
    return stage?.moods ?? { energy: 0.6, brightness: 0.55, space: 0.65 }
  })
  const displayMoods = createMemo(() => liveMoods() ?? fallbackMoods())

  const togglePlay = () => {
    void startAudio()
    setPlaying((on) => !on)
  }

  const nextTrack = () => {
    void startAudio()
    djController?.skipNext()
  }

  const selectStation = (id: DjStationId) => {
    void startAudio()
    setStationId(id)
    djController?.setStation(id)
  }

  const toggleAutoRotate = () => {
    const current = snapshot()
    if (current === undefined) return
    djController?.setAutoRotate(!current.autoRotate.enabled)
  }

  const selectEngineMode = (mode: DjEngineMode) => {
    setEngineMode(mode)
    if (mode === 'wasm') {
      void startAudio()
    }
  }

  const selectAutoLength = () => {
    setVariableLength(true)
    setBarsPerTrack(48)
    djController?.setBarsPerTrack(48)
  }

  const selectBarsPerTrack = (bars: number) => {
    setVariableLength(false)
    setBarsPerTrack(bars)
    djController?.setBarsPerTrack(bars)
  }

  const handleStatus = (status: SoundtrackStatus) => {
    latestStatus = status
    const isNewBar = status.bar !== lastStatusBar
    let planDelayMs = SOUNDTRACK_LOOKAHEAD_S * 1000
    if (isNewBar) {
      const isFirstBar = barAnchors.length === 0
      const barLeadSec = isFirstBar ? CLOCK_RUN_UP_S : SOUNDTRACK_LOOKAHEAD_S
      lastStatusBar = status.bar
      let nowAudio = 0
      try {
        nowAudio = Tone.getContext().currentTime
      } catch {
        nowAudio = 0
      }
      const audibleAt =
        status.at !== undefined && Number.isFinite(status.at)
          ? status.at
          : nowAudio + barLeadSec
      planDelayMs = Math.max(0, (audibleAt - nowAudio) * 1000)
      const currentSnap = latestSnapshot ?? untrack(snapshot)
      barAnchors.push({
        bar: status.bar,
        barInTrack: currentSnap?.barInTrack ?? 0,
        trackIndex: currentSnap?.current.index ?? 0,
        tempo: currentSnap?.current.tempo ?? 110,
        reportedAt: nowAudio,
        audibleAt,
      })
      if (barAnchors.length > 4) barAnchors.shift()
    }
    if (
      !isNewBar ||
      untrack(visualSync) === 'lookahead' ||
      untrack(activePlan) === undefined
    ) {
      clearPendingPlanTimers()
      planEpoch += 1
      applyStatusPlan(status)
      return
    }
    const scheduledEpoch = ++planEpoch
    const timer = setTimeout(() => {
      pendingPlanTimers.delete(timer)
      if (scheduledEpoch !== planEpoch) return
      applyStatusPlan(status)
    }, planDelayMs)
    pendingPlanTimers.add(timer)
  }

  const releaseNote = (part: string, note: number) => {
    const key = `${part}:${note}`
    const existing = noteTimers.get(key)
    if (existing !== undefined) {
      clearTimeout(existing)
      noteTimers.delete(key)
    }
    const { set: setPartNotes } = getPartNoteSignal(part)
    setPartNotes((current) => {
      if (!current.has(note)) return current
      const nextSet = new Set(current)
      nextSet.delete(note)
      return nextSet
    })
  }

  const applyActivity = (midi: Midi) => {
    const part = midi.part
    if (midi.kind === 'off') {
      releaseNote(part, midi.note)
      return
    }

    const existing = ledTimers.get(part)
    if (existing !== undefined) clearTimeout(existing)

    setActiveParts((prev) => {
      if (prev.has(part)) return prev
      const next = new Set(prev)
      next.add(part)
      return next
    })

    const timer = setTimeout(() => {
      ledTimers.delete(part)
      setActiveParts((prev) => {
        if (!prev.has(part)) return prev
        const next = new Set(prev)
        next.delete(part)
        return next
      })
    }, LED_DECAY_MS)
    ledTimers.set(part, timer)

    const noteKey = `${part}:${midi.note}`
    const existingNoteTimer = noteTimers.get(noteKey)
    if (existingNoteTimer !== undefined) clearTimeout(existingNoteTimer)
    const { set: setPartNotes } = getPartNoteSignal(part)
    setPartNotes((current) => {
      if (current.has(midi.note)) return current
      const nextSet = new Set(current)
      nextSet.add(midi.note)
      return nextSet
    })
    const autoMs = part === 'drums' ? DRUM_NOTE_DECAY_MS : SYNTH_NOTE_DECAY_MS
    noteTimers.set(
      noteKey,
      setTimeout(() => releaseNote(part, midi.note), autoMs)
    )
  }

  const handleActivity = (midi: Midi) => {
    if (visualSync() === 'lookahead') {
      applyActivity(midi)
      return
    }
    const delayMs = Math.max(
      0,
      (midi.at - Tone.getContext().currentTime) * 1000
    )
    if (delayMs <= 4) {
      applyActivity(midi)
      return
    }
    const timer = setTimeout(() => {
      pendingActivityTimers.delete(timer)
      applyActivity(midi)
    }, delayMs)
    pendingActivityTimers.add(timer)
  }

  const handleLiveRig = (rig: Rig, moods: SoundMoods) => {
    setLiveRig(rig)
    setLiveMoods(moods)
  }

  const healthLogger = createHealthLogger({
    globalKey: '__studioAudioHealth',
    onEvent: (event) => {
      if (
        event.kind === 'nan-poison' ||
        event.kind === 'silent-dropout' ||
        event.kind === 'clock-frozen' ||
        event.kind === 'audio-error'
      ) {
        const snap = untrack(snapshot)
        try {
          void fetch('/api/telemetry', {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({
              kind: 'audio-health',
              event,
              track: snap?.current.index,
              stationId: snap?.station.id,
              activeRig: snap?.current.rigId,
            }),
          }).catch(() => {
            // Ignore outside dev server.
          })
        } catch {
          // Ignore fetch errors.
        }
      }
    },
  })

  const submitFeedback = (
    tags: readonly DjTelemetryTag[],
    note: string
  ): DjTelemetryEvent => {
    const ctrl = djController
    const raw = ctrl?.snapshot()
    if (ctrl === undefined || raw === undefined) {
      throw new Error('DJ controller not initialized')
    }
    const plan = activePlan()
    const health = healthSnapshot()
    const liveState: Record<string, unknown> = {
      moods: displayMoods(),
      activeRig: raw.current.rigId,
      engineMode: engineMode(),
      visualSync: visualSync(),
      volume: volume(),
      mutedParts: [...mutedParts()],
      soloPart: soloPart(),
      ...(health !== undefined && { healthSnapshot: health }),
      ...(plan !== undefined && {
        section: plan.section,
        chord: plan.chord,
        patterns: plan.patterns,
      }),
    }
    const payload = ctrl.recordTelemetry({
      kind: 'sounds-bad',
      ...(tags.length > 0 && { tag: tags.join(',') }),
      ...(note.length > 0 && { note }),
      ...(typeof window !== 'undefined' && { url: window.location.href }),
      liveState,
    })
    const event = buildTelemetryEvent(raw, payload, tags, note)
    setTelemetry(saveTelemetryEvent(event))
    return event
  }

  return (
    <main class="dj-shell">
      <DjSoundtrack
        station={stationId()}
        seed={initial.seed}
        initialTrack={initial.track}
        autoRotate={{ enabled: initial.drift, everyTracks: 3 }}
        barsPerTrack={barsPerTrack()}
        variableTrackLength={variableLength()}
        dualDeck={true}
        playing={soundtrackPlaying()}
        volume={volume()}
        tempoBars={8}
        fade={RIG_CROSSFADE_S}
        mutedParts={mutedParts()}
        soloPart={soloPart()}
        synthFactory={activeSynthFactory()}
        onController={(ctrl) => {
          djController = ctrl
        }}
        onSnapshot={handleEngineSnapshot}
        onStatus={handleStatus}
        onDeckMixerSnapshot={setDeckMixerSnapshot}
        onActivity={handleActivity}
        onLiveRig={handleLiveRig}
        onHealthEvent={healthLogger.handleEvent}
        onHealthSnapshot={setHealthSnapshot}
      />

      <Show when={snapshot()}>
        {(snap) => (
          <>
            <TransportBar
              playing={playing()}
              volume={volume()}
              snapshot={snap()}
              plan={activePlan()}
              deckMixerSnapshot={deckMixerSnapshot()}
              playheadBar={playheadBar()}
              healthSnapshot={healthSnapshot()}
              engineMode={engineMode()}
              visualSync={visualSync()}
              wasmStatus={wasmStatus()}
              needsAudioGesture={needsAudioGesture()}
              reconnecting={reconnecting()}
              telemetryCount={telemetry().length}
              telemetryEvents={telemetry()}
              onTogglePlay={togglePlay}
              onResumeAudio={resumeAudio}
              onNextTrack={nextTrack}
              onSelectStation={selectStation}
              onToggleAutoRotate={toggleAutoRotate}
              variableLength={variableLength()}
              onSelectAutoLength={selectAutoLength}
              onSelectBarsPerTrack={selectBarsPerTrack}
              onSelectEngineMode={selectEngineMode}
              onSelectVisualSync={setVisualSync}
              onVolumeChange={setVolume}
              onSubmitFeedback={submitFeedback}
            />

            <SignalFlow
              snapshot={snap()}
              rig={displayRig()}
              moods={displayMoods()}
              playing={playing()}
              activeParts={activeParts()}
              plan={activePlan()}
              spotlight={spotlight()}
              deckMixerSnapshot={deckMixerSnapshot()}
            />
          </>
        )}
      </Show>

      <DawRack
        rig={displayRig()}
        playing={playing()}
        engineMode={engineMode()}
        wasmStatus={wasmStatus()}
        activeParts={activeParts()}
        getPartNotes={readPartNotes}
        snapshot={snapshot()}
        plan={activePlan()}
        spotlight={spotlight()}
        activeStep={activeStep()}
      />

      <ConsoleStrip
        rig={displayRig()}
        playing={playing()}
        activeParts={activeParts()}
        volume={volume()}
        spotlight={spotlight()}
        mutedParts={mutedParts()}
        soloPart={soloPart()}
        onToggleMute={toggleMute}
        onToggleSolo={toggleSolo}
        onResetMuteSolo={resetMuteSolo}
      />
    </main>
  )
}
