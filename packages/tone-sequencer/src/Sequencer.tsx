import { createAudioEffect } from '@heygrady/solid-tone/primitives'
import QuickLRU from 'quick-lru'
import type { ParentComponent } from 'solid-js'
import { createSignal, flush, untrack } from 'solid-js'
import type { DispatchOptions } from './context.js'
import { SequencerContext } from './context.js'
import type { NoteEvent } from './primitives/types.js'
import { _cascade } from './profiling/cascadeProfiler.js'
import { useTransport } from './transport/TransportContext.js'
import { useTrack } from './useTrack.js'
import type { WindowMeta } from './utils.js'
import { parseWindowKey } from './utils.js'

export interface SequencerProps {
  /** How many bars ahead of playback to generate (default 4) */
  bufferAhead?: number
  /**
   * How often to run buffer-refill checks while playing.
   * Uses Tone.Transport notation (e.g. '4n', '8n', '16n').
   * Defaults to '8n' for tighter refill cadence.
   */
  refillSubdivision?: string
  /**
   * Whether to pre-prime the first bar while stopped so playback starts
   * without waiting for a full buffer refill. Defaults to true.
   */
  prePrimeWhileStopped?: boolean
  /**
   * Clear scheduled events and dedup cache on each transition to started.
   * Useful for modes that require deterministic "fresh start" auditioning.
   * Defaults to false.
   */
  resetOnStart?: boolean
}

export const Sequencer: ParentComponent<SequencerProps> = (props) => {
  const transport = useTransport()
  const track = useTrack()

  // Window de-duplication cache (QuickLRU with onEviction cleanup).
  // It keeps the size that fits the first `bufferAhead`.
  const dispatchedWindows = new QuickLRU<string, WindowMeta>({
    maxSize: untrack(() => props.bufferAhead ?? 4) + 2,
    onEviction: (_key, meta) => {
      track.clearEventsForWindow(meta.windowKey)
    },
  })

  // Track previous bar for seek detection
  let previousPlaybackBar = -1

  // ── WriteHead: stays bufferAhead bars ahead of currentBar ──────────────

  // A plain variable, because the code below moves it and reads it back at
  // once, and a signal only shows its new value after a flush. The generators
  // follow `barRange`, which is always the one bar at the write head. It is a
  // new object at every move, so a bar that is moved away from and back to
  // before the flush is generated again.
  let writeHead = 0
  const [barRange, setBarRange] = createSignal({ start: 0, end: 1 })
  const moveWriteHead = (bar: number) => {
    if (bar === writeHead) return
    writeHead = bar
    setBarRange({ start: bar, end: bar + 1 })
  }

  // Target for the microtask advance loop
  let advanceTarget = 0

  /** Advance writeHead one bar per microtask to avoid blocking the UI */
  function advanceStep() {
    if (writeHead >= advanceTarget) return
    moveWriteHead(writeHead + 1)
    if (writeHead < advanceTarget) queueMicrotask(advanceStep)
    // Generate this bar now. The next step would replace it.
    flush()
  }

  /** Set a new advance target and kick off the microtask loop if needed */
  function advanceWriteHead(target: number) {
    advanceTarget = target
    if (writeHead < target) queueMicrotask(advanceStep)
  }

  const buffer = () => props.bufferAhead ?? 4

  // ── Advance trigger: keep writeHead ahead of currentBar ────────────────
  // Runs at every new bar, and on refill ticks to refill incrementally
  // (bar-at-a-time generation). This keeps the write head close to "now" while
  // avoiding whole-buffer stalls at start.

  const refill = (target: number) => {
    if (writeHead < target) advanceWriteHead(target)
  }

  createAudioEffect(
    () =>
      transport.state() === 'started'
        ? transport.currentBar() + buffer()
        : null,
    (target) => {
      if (target !== null) refill(target)
    }
  )

  createAudioEffect(
    () =>
      transport.state() === 'started'
        ? (props.refillSubdivision ?? '8n')
        : null,
    (subdivision) => {
      if (subdivision === null) return
      const id = transport.transport.scheduleRepeat(
        () => refill(transport.currentBar() + buffer()),
        subdivision,
        '0:0:0'
      )
      return () => transport.transport.clear(id)
    }
  )

  // ── Priming: seed generation window when transport starts ──────────────
  // Seeds the next bar immediately, then beat-tick refill handles the rest.
  // Do not clear scheduled events here; stop already clears and pre-prime
  // may have queued the first bar for instant playback.

  createAudioEffect(
    () => ({
      state: transport.state(),
      buffer: buffer(),
      reset: props.resetOnStart ?? false,
    }),
    ({ state, buffer, reset }) => {
      if (state !== 'started') return
      const current = untrack(transport.currentBar)
      if (reset) {
        track.clearScheduledEvents()
        dispatchedWindows.clear()
        // Force regeneration from the current bar after clearing pre-primed
        // windows so the first audition pass is not silent.
        moveWriteHead(current)
        advanceTarget = current
      }

      // If pre-prime already advanced beyond current, do not rewind writeHead.
      // Rewinding here regenerates already-scheduled windows (first-loop dupes).
      if (writeHead <= current) moveWriteHead(current)
      refill(current + buffer)
    }
  )

  // ── Stop: reset writeHead and caches ───────────────────────────────────

  createAudioEffect(
    () => ({
      state: transport.state(),
      prePrime: props.prePrimeWhileStopped ?? true,
    }),
    ({ state, prePrime }) => {
      if (state !== 'stopped') return
      // Cancel all pending note events on the transport
      track.clearScheduledEvents()
      dispatchedWindows.clear()
      moveWriteHead(0)
      advanceTarget = 0
      if (prePrime) {
        const current = untrack(transport.currentBar)
        moveWriteHead(current)
        // Prime only the current bar while stopped to avoid stale buildup.
        advanceWriteHead(current + 1)
      }
      previousPlaybackBar = -1
    }
  )

  // ── Seek/loop handling ─────────────────────────────────────────────────
  // Detects backward jumps or skips during playback (looping, explicit seek)
  // and re-primes from the new position.

  createAudioEffect(
    () => ({
      state: transport.state(),
      current: transport.currentBar(),
      buffer: buffer(),
    }),
    ({ state, current, buffer }) => {
      const t0 = performance.now()
      if (state === 'started' && previousPlaybackBar >= 0) {
        const delta = current - previousPlaybackBar
        if (delta < 0 || delta > 1) {
          track.clearScheduledEvents()
          dispatchedWindows.clear()
          moveWriteHead(current)
          advanceTarget = current
          advanceWriteHead(current + buffer)
        }
      }
      previousPlaybackBar = current
      _cascade.seekEffectTime += performance.now() - t0
      _cascade.seekEffectCount++
    }
  )

  // ── Dispatch with dedup ────────────────────────────────────────────────

  /**
   * Dispatch events to the audio registry with optional window de-duplication.
   *
   * When a `windowKey` is provided, dispatch checks a QuickLRU cache of
   * recently dispatched windows. If the key already exists, the dispatch is
   * silently skipped to prevent duplicate note scheduling. LRU eviction
   * automatically cleans up orphaned transport events via onEviction.
   *
   * Key format (set by Clip): `${clipId}:${barStart}:${barEnd}`
   *
   * Cache behavior:
   * - Maximum size: bufferAhead + 2 entries (LRU eviction with cleanup)
   * - Cleared on transport stop (position resets)
   * - Cleared on seek (non-sequential bar jump detected)
   *
   * @param events - The note events to schedule
   * @param windowKey - Optional de-duplication key. If provided, duplicate
   *   dispatches for the same key are blocked unless replaceWindow is set.
   * @param options - Optional dispatch controls for live replacement flows.
   */
  const dispatch = (
    events: NoteEvent[],
    windowKey?: string,
    options?: DispatchOptions
  ) => {
    if (windowKey && options?.replaceWindow) {
      track.clearScheduledEventsForWindow(windowKey)
    }

    if (windowKey) {
      if (dispatchedWindows.has(windowKey) && !options?.replaceWindow) {
        return
      }

      const meta = parseWindowKey(windowKey)
      dispatchedWindows.set(windowKey, meta)
    }

    if (options?.clearScheduledBeforeDispatch) {
      track.clearScheduledEvents()
    }

    track.scheduleEvents(events, windowKey)
  }

  // ── Invalidate: "CD swap" for live event data replacement ──────────────

  /**
   * Selectively clear scheduled events for future bars and regenerate them,
   * while preserving the currently-playing bar to avoid audible gaps.
   *
   * Use for structural changes (scene reorder, preset swap) where bar-level
   * latency is acceptable.
   *
   * Window key format (set by Clip): `${clipId}:${barStart}:${barEnd}`
   */
  const invalidate = () => {
    // Nothing to invalidate while stopped
    if (untrack(transport.state) !== 'started') return

    const current = untrack(transport.currentBar)

    // Clear only future windows — preserve the currently-playing bar.
    // QuickLRU .delete() does NOT trigger onEviction, so transport events must
    // be cleared explicitly before removing the key from the cache.
    const keysToRemove: string[] = []
    for (const [key, meta] of dispatchedWindows) {
      if (meta.barStart > current) {
        keysToRemove.push(key)
      }
    }
    for (const key of keysToRemove) {
      track.clearEventsForWindow(key)
      dispatchedWindows.delete(key)
    }

    // Start regeneration from the next bar (current bar is preserved)
    moveWriteHead(current + 1)
    advanceTarget = current + 1
    advanceWriteHead(current + 1 + untrack(buffer))
  }

  /**
   * Immediately invalidate and replace all events for the current bar onward.
   * Clears ALL scheduled events from the current bar start (not just from the
   * current step), then regenerates through the normal reactive cascade.
   *
   * Clearing from the bar start is essential for looping transports: Tone.js
   * transport.schedule() events persist across loop iterations, so stale events
   * before the current step would keep firing with old data on every loop pass.
   *
   * Use for live editing (note drag, add, delete) where the user expects
   * instant feedback.
   */
  const invalidateImmediate = () => {
    if (untrack(transport.state) !== 'started') return

    const current = untrack(transport.currentBar)
    const barStartStep = current * 16

    // Clear ALL scheduled events from the bar start onward.
    // In a looping transport, transport.schedule() events persist across loop
    // iterations — stale events before the current step would keep firing with
    // old data on every loop. Clearing from the bar start ensures ALL events
    // in the current bar are replaced with fresh data.
    track.clearEventsAfterStep(barStartStep)

    // Remove affected window keys from the QuickLRU dedup cache.
    // QuickLRU .delete() does NOT trigger onEviction, but we already cleared
    // events via clearEventsAfterStep — just remove the cache entries.
    const keysToRemove: string[] = []
    for (const [key, meta] of dispatchedWindows) {
      if (meta.barStart >= current) {
        keysToRemove.push(key)
      }
    }
    for (const key of keysToRemove) {
      dispatchedWindows.delete(key)
    }

    // Regenerate from CURRENT bar (not current+1). The generator re-runs for
    // the current bar, emits all events, and all are scheduled on the transport.
    // Tone.js won't fire past events in the current loop iteration.
    moveWriteHead(current)
    advanceTarget = current
    advanceWriteHead(current + untrack(buffer))
  }

  return (
    <SequencerContext
      value={{
        getBarRange: barRange,
        dispatch,
        invalidate,
        invalidateImmediate,
      }}
    >
      {props.children}
    </SequencerContext>
  )
}
