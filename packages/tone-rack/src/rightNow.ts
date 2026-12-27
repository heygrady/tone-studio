import { getContext } from 'tone'

/**
 * The present, for a knob that somebody turns. `Tone.now()` is a little ahead of
 * it, and in a recording `Tone.immediate()` is always 0.
 */
export function rightNow(): number {
  const context = getContext()
  return context.isOffline ? context.now() : context.immediate()
}
