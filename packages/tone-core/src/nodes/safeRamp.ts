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
  readonly context?:
    | { readonly isOffline?: boolean; readonly state?: string }
    | undefined
  readonly units?: string | undefined
  readonly convert?: boolean | undefined
  cancelAndHoldAtTime(time: number): this
  cancelScheduledValues?(time: number): this
  setValueAtTime?(value: RampableValue, time: number): this
  linearRampTo?(
    value: RampableValue,
    rampTime: number,
    startTime?: number
  ): this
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
  const ctx = signal.context
  const isSuspended =
    ctx !== undefined && !ctx.isOffline && ctx.state === 'suspended'
  const startTime =
    time !== undefined && Number.isFinite(time) ? time : isSuspended ? 0 : now()
  const duration = Number.isFinite(rampTime) ? Math.max(0, rampTime) : 0

  // While the AudioContext is suspended (before user gesture), jump straight to
  // the target value so ToneConstantSource never accumulates mid-ramp events
  // that can fail interpolation when Context.emit('statechange', 'running')
  // replays them onto native AudioParams.
  if (
    (settling || duration <= 0 || isSuspended) &&
    signal.setValueAtTime !== undefined
  ) {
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

  // Tone.Filter.gain / BiquadFilter.gain use `{ units: 'decibels', convert: false }`
  // (signed raw dB values like -1.5 dB). Calling Tone's `.rampTo()` on them invokes
  // `exponentialRampTo()`, which produces NaN across zero/negative dB. A linear ramp
  // in raw dB is smooth, exponential in amplitude, and never produces NaN.
  if (
    signal.units === 'decibels' &&
    signal.convert === false &&
    signal.linearRampTo !== undefined
  ) {
    signal.linearRampTo(value, duration, startTime)
  } else {
    signal.rampTo(value, duration, startTime)
  }

  audioProbe.onRamp?.(performance.now() - t0)
}
