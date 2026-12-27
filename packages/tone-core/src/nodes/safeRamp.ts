import { now } from 'tone'
import { audioProbe } from './audioProbe.js'

/**
 * Value types that Tone.js rampTo() accepts.
 * Includes numbers, Tone.js unit strings (e.g., "C4" for frequency, "4n" for time),
 * and TimeObject (e.g., { "4n": 2 }).
 */
type RampableValue = number | string | object

/**
 * Interface for objects that support cancelAndHoldAtTime and rampTo.
 * This covers Tone.Signal and Tone.Param with any unit type.
 */
interface RampableSignal {
  cancelAndHoldAtTime(time: number): this
  cancelScheduledValues?(time: number): this
  setValueAtTime?(value: RampableValue, time: number): this
  rampTo(value: RampableValue, rampTime: number, startTime?: number): this
}

let settling = false

/**
 * Run `action` with every `safeRamp` inside it jumping straight to its value.
 *
 * For a node that was just made: it makes no sound yet, so a jump cannot click,
 * and a ramp would play the first hit with the wrong level or tone.
 */
export function withoutRamps(action: () => void): void {
  settling = true
  try {
    action()
  } finally {
    settling = false
  }
}

/**
 * Ramp a Tone.js signal to a value, clearing what was planned for it before.
 *
 * Call it as often as you like. Plain `rampTo` adds to the plan every time, so a
 * value that changes on every frame piles up until audio crackles.
 *
 * @param signal - The Tone.Signal or Tone.Param to automate
 * @param value - The target value
 * @param rampTime - Duration of the ramp in seconds
 * @param time - Optional start time (defaults to Tone.now())
 *
 * @example
 * ```typescript
 * safeRamp(synth.volume, -12, 0.1)
 * ```
 */
export function safeRamp(
  signal: RampableSignal,
  value: RampableValue,
  rampTime: number,
  time?: number
): void {
  // Allow -Infinity (Tone.js dB silence / mute), but ignore NaN and +Infinity.
  if (
    typeof value === 'number' &&
    (Number.isNaN(value) || value === Number.POSITIVE_INFINITY)
  ) {
    return
  }
  const t0 = performance.now()
  const startTime = time !== undefined && Number.isFinite(time) ? time : now()
  const duration = Number.isFinite(rampTime) ? Math.max(0, rampTime) : 0

  if ((settling || duration <= 0) && signal.setValueAtTime !== undefined) {
    signal.cancelScheduledValues?.(startTime)
    signal.setValueAtTime(value, startTime)
    return
  }

  // Freeze the value at its current calculated point (handling mid-ramp state)
  // and cancel all future scheduled events. Tone.js's Param.cancelAndHoldAtTime
  // can throw RangeError (NaN) when cancelling an overlapping same-tick ramp;
  // fall back to cancelScheduledValues so live parameter glides never crash.
  try {
    signal.cancelAndHoldAtTime(startTime)
  } catch {
    signal.cancelScheduledValues?.(startTime)
  }

  // Schedule the new ramp from this clean slate
  signal.rampTo(value, duration, startTime)

  audioProbe.onRamp?.(performance.now() - t0)
}
