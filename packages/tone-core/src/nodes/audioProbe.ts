/**
 * Lets another package time parameter updates and track live Tone.js node counts.
 * Timing callbacks are empty by default; node counters stay O(1) integers.
 */
export interface AudioProbe {
  /** Milliseconds spent in one `safeRamp` call. */
  onRamp?: (ms: number) => void
  /** Milliseconds spent in one node's `sync` function. */
  onSync?: (ms: number) => void
  /** Currently live tracked audio nodes (created minus disposed). */
  activeNodes: number
  /** Cumulative count of tracked audio nodes created. */
  createdNodes: number
  /** Cumulative count of tracked audio nodes disposed. */
  disposedNodes: number
}

export const audioProbe: AudioProbe = {
  activeNodes: 0,
  createdNodes: 0,
  disposedNodes: 0,
}

/** Increment tracked node creation counters. */
export function trackNodeCreated(): void {
  audioProbe.createdNodes += 1
  audioProbe.activeNodes += 1
}

/** Increment tracked node disposal counters (clamping `activeNodes >= 0`). */
export function trackNodeDisposed(): void {
  audioProbe.disposedNodes += 1
  audioProbe.activeNodes = Math.max(0, audioProbe.activeNodes - 1)
}

/** Reset tracked node counters (useful in tests). */
export function resetNodeCounters(): void {
  audioProbe.activeNodes = 0
  audioProbe.createdNodes = 0
  audioProbe.disposedNodes = 0
}
