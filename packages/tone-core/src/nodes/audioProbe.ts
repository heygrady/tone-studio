/**
 * Lets another package time the parameter updates this package makes.
 * Empty by default, so nothing is measured unless someone asks.
 */
export interface AudioProbe {
  /** Milliseconds spent in one `safeRamp` call. */
  onRamp?: (ms: number) => void
  /** Milliseconds spent in one node's `sync` function. */
  onSync?: (ms: number) => void
}

export const audioProbe: AudioProbe = {}
