import { createAudioEffect } from '@heygrady/solid-tone/primitives'
import { DEFAULT_TIME_SIGNATURE, type TimeSignature } from '@heygrady/tone-math'
import {
  type Accessor,
  createContext,
  createSignal,
  flush,
  onCleanup,
  type ParentComponent,
  untrack,
  useContext,
} from 'solid-js'
import * as Tone from 'tone'
import { parseBarFromPosition } from './position.js'
import {
  TransportService,
  type TransportState,
  type TransportTimingAuthority,
} from './TransportService.js'

// ─────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────

export interface TransportContextValue {
  /** The Tone.Transport instance */
  transport: ReturnType<typeof Tone.getTransport>
  /** Reactive BPM accessor */
  bpm: Accessor<number>
  /** Reactive transport state accessor */
  state: Accessor<TransportState>
  /** Reactive time signature accessor */
  timeSignature: Accessor<TimeSignature>
  /**
   * Reactive current bar accessor (coarse-grained).
   * Updates once per bar for composition-level reactivity.
   * Bar numbering starts at 0.
   */
  currentBar: Accessor<number>
  /**
   * Reactive current beat within the bar.
   * Updates on each beat for finer-grained reactivity.
   * Range depends on time signature (0 to numerator-1).
   */
  currentBeat: Accessor<number>
  /** Set BPM */
  setBpm: (bpm: number, authority?: TransportTimingAuthority) => void
  /** Set time signature (updates beat tracking accordingly) */
  setTimeSignature: (
    ts: TimeSignature,
    authority?: TransportTimingAuthority
  ) => void
  /** Enable/disable arrangement timing authority over bootstrap writers */
  setArrangementAuthorityActive: (active: boolean) => void
  /** Start transport */
  start: (time?: number) => void
  /** Stop transport (resets position) */
  stop: (time?: number) => void
  /** Pause transport (maintains position) */
  pause: (time?: number) => void
  /** Get current position in Bars:Beats:Sixteenths */
  getPosition: () => string
  /** Set position */
  setPosition: (position: string | number) => void
  /**
   * Parse position string into bar number.
   * @param position - Position in "Bars:Beats:Sixteenths" format
   * @returns Bar number (0-indexed)
   */
  parseBarFromPosition: (position: string) => number
  /**
   * Whether Tone.Draw is used to defer signal updates from audio-thread
   * callbacks to the main thread. Keeps reactive computations off the
   * audio scheduling path. Defaults to true.
   */
  useDraw: Accessor<boolean>
  /** Toggle Tone.Draw deferral. See {@link useDraw}. */
  setUseDraw: (use: boolean) => void
}

// ─────────────────────────────────────────────────────────────
// Context
// ─────────────────────────────────────────────────────────────

const TransportContext = createContext<TransportContextValue | null>(null)

// ─────────────────────────────────────────────────────────────
// Provider
// ─────────────────────────────────────────────────────────────

export const TransportProvider: ParentComponent<{ useDraw?: boolean }> = (
  props
) => {
  const transport = Tone.getTransport()

  // Reactive signals for transport state
  // Safety check for transport.bpm which can be undefined in some test environments
  const initialBpm = () => {
    try {
      return transport.bpm.value
    } catch {
      return 120
    }
  }
  const [bpm, setBpmSignal] = createSignal(initialBpm())
  const [state, setStateSignal] = createSignal<TransportState>(transport.state)
  const [timeSignature, setTimeSignatureSignal] = createSignal<TimeSignature>(
    DEFAULT_TIME_SIGNATURE
  )
  // The prop is the first value only. `setUseDraw` changes it later.
  const initialUseDraw = untrack(() => props.useDraw ?? false)
  const [useDraw, setUseDraw] = createSignal(initialUseDraw)

  // Coarse-grained bar tracking for composition
  const [currentBar, setCurrentBar] = createSignal(0)
  const [currentBeat, setCurrentBeat] = createSignal(0)

  // Initialize TransportService
  const service = new TransportService(transport, {
    onStateChange: setStateSignal,
    onBarChange: setCurrentBar,
    onBeatChange: setCurrentBeat,
    onBpmChange: setBpmSignal,
    onTimeSignatureChange: setTimeSignatureSignal,
    // The transport plays its events in order. A sequencer that has to change
    // the notes of this beat must do it before the next event.
    onTick: flush,
    useDraw: initialUseDraw,
  })

  createAudioEffect(timeSignature, (ts) => service.scheduleBarBeatTracking(ts))
  createAudioEffect(useDraw, (use) => service.setUseDraw(use))

  onCleanup(() => {
    service.dispose()
  })

  const value: TransportContextValue = {
    transport,
    bpm,
    state,
    timeSignature,
    currentBar,
    currentBeat,
    useDraw,
    setUseDraw,
    setTimeSignature: (ts, authority) =>
      service.setTimeSignature(ts, authority),
    setArrangementAuthorityActive: (active) =>
      service.setArrangementAuthorityActive(active),
    setBpm: (v, authority) => service.setBpm(v, authority),
    start: (t) => service.start(t),
    stop: (t) => service.stop(t),
    pause: (t) => service.pause(t),
    getPosition: () => service.getPosition(),
    setPosition: (p) => service.setPosition(p),
    parseBarFromPosition,
  }

  return <TransportContext value={value}>{props.children}</TransportContext>
}

// ─────────────────────────────────────────────────────────────
// Hooks
// ─────────────────────────────────────────────────────────────

/**
 * Access the full TransportContext value.
 * @throws Error if used outside of TransportProvider
 */
export function useTransport(): TransportContextValue {
  const ctx = useContext(TransportContext)
  if (!ctx) {
    throw new Error('useTransport must be used within TransportProvider')
  }
  return ctx
}

/**
 * Domain-specific hook: Get reactive BPM.
 * @returns Accessor that returns current BPM
 */
export function useBpm(): Accessor<number> {
  const { bpm } = useTransport()
  return bpm
}

/**
 * Domain-specific hook: Get reactive transport state.
 * @returns Accessor that returns 'started' | 'stopped' | 'paused'
 */
export function useTransportState(): Accessor<TransportState> {
  const { state } = useTransport()
  return state
}

/**
 * Domain-specific hook: Check if transport is playing.
 * @returns Accessor that returns true if transport is started
 */
export function useIsPlaying(): Accessor<boolean> {
  const { state } = useTransport()
  return () => state() === 'started'
}

/**
 * Domain-specific hook: Get current bar number (coarse-grained).
 * Updates once per bar - ideal for composition-level reactivity.
 * @returns Accessor that returns current bar number (0-indexed)
 */
export function useCurrentBar(): Accessor<number> {
  const { currentBar } = useTransport()
  return currentBar
}

/**
 * Domain-specific hook: Get current beat within bar.
 * Updates on each beat - finer-grained than useCurrentBar.
 * Range depends on the active time signature (0 to numerator-1).
 * @returns Accessor that returns current beat within the bar
 */
export function useCurrentBeat(): Accessor<number> {
  const { currentBeat } = useTransport()
  return currentBeat
}

/**
 * Domain-specific hook: Get current time signature.
 * @returns Accessor that returns the active TimeSignature
 */
export function useTimeSignature(): Accessor<TimeSignature> {
  const { timeSignature } = useTransport()
  return timeSignature
}

/**
 * Domain-specific hook: Subscribe to bar boundary events.
 * Useful for triggering section changes, macro updates, etc.
 * @param callback - Function called when bar changes
 * @returns Accessor that returns current bar number
 */
export function useOnBarChange(
  callback: (bar: number) => void
): Accessor<number> {
  const { currentBar } = useTransport()

  let lastBar: number | undefined

  createAudioEffect(currentBar, (bar) => {
    if (lastBar !== undefined) callback(bar)
    lastBar = bar
  })

  return currentBar
}
