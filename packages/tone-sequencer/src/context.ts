import type { Accessor } from 'solid-js'
import { createContext } from 'solid-js'
import type { TransformFn } from './primitives/transformer.js'
import type { NoteEvent } from './primitives/types.js'

export interface DispatchOptions {
  /**
   * Allow replacing an already dispatched window key rather than dropping
   * it as a duplicate.
   */
  replaceWindow?: boolean
  /**
   * Clear the track's currently scheduled future events before dispatching.
   * Useful for live clip replacement flows.
   */
  clearScheduledBeforeDispatch?: boolean
}

export interface SequencerContextValue {
  /** Reactive accessor for the current scheduling window */
  getBarRange: Accessor<{ start: number; end: number }>
  /**
   * Bridge to AudioRegistry with optional window de-duplication.
   *
   * When a `windowKey` is provided, the Sequencer maintains a QuickLRU cache
   * (bufferAhead + 2 entries) of recently dispatched keys. Duplicate keys are
   * silently skipped. LRU eviction automatically calls clearEventsForWindow to
   * clean up orphaned transport events. The cache is cleared on transport stop
   * and on seek (non-sequential bar jumps).
   *
   * @param events - The note events to schedule
   * @param windowKey - Optional de-duplication key
   *   (format: `${clipId}:${barStart}:${barEnd}`).
   *   If provided, duplicate dispatches for the same key are ignored.
   */
  dispatch: (
    events: NoteEvent[],
    windowKey?: string,
    options?: DispatchOptions
  ) => void
  /**
   * Clear scheduled events, dedup cache, and reset the write head to the
   * current playback bar. Forces full buffer regeneration from generators.
   *
   * Use this for "CD swap" scenarios where event data has changed and
   * generators need to re-run with fresh data.
   */
  invalidate: () => void
  /**
   * Immediately invalidate from the current transport step onward.
   * Clears already-buffered events, sets a cutover filter to prevent
   * double-triggering of already-played notes, and regenerates from
   * the current bar through the normal reactive cascade.
   *
   * Use for live editing where the user expects instant feedback
   * (~44ms latency at 86 BPM = one sixteenth note).
   */
  invalidateImmediate: () => void
}

export interface ClipContextValue {
  /** Generators call this to push raw NoteEvents into the pipeline */
  emit: (events: NoteEvent[], options?: DispatchOptions) => void

  /** Transformers call this to register their logic. Returns what removes it. */
  register: (id: symbol, fn: TransformFn, priority: number) => () => void

  /** Access to the parent Sequencer's range */
  getBarRange: Accessor<{ start: number; end: number }>
}

export const SequencerContext = createContext<SequencerContextValue | null>(
  null
)
export const ClipContext = createContext<ClipContextValue | null>(null)
