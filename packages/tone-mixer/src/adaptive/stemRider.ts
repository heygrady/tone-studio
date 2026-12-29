export interface StemRiderOptions {
  /** Target stem loudness in LUFS. Default `-18`. */
  readonly targetLufs?: number | undefined
  /** Maximum positive boost in dB. Default `4.5`. */
  readonly maxBoostDb?: number | undefined
  /** Maximum negative cut in dB (positive magnitude). Default `4.5`. */
  readonly maxCutDb?: number | undefined
  /** Error deadband around `targetLufs` in dB where gain holds steady. Default `0.75`. */
  readonly deadbandDb?: number | undefined
  /** Proportional gain. Default `0.35`. */
  readonly kp?: number | undefined
  /** Integral gain (per second). Default `0.25`. */
  readonly ki?: number | undefined
  /** Silence gate threshold in LUFS (freeze integrator below this). Default `-45`. */
  readonly gateLufs?: number | undefined
  /** Maximum downward slew rate in dB/s (catching hot spikes). Default `4.0`. */
  readonly maxAttackDbPerSec?: number | undefined
  /** Maximum upward slew rate in dB/s (smooth recovery). Default `1.5`. */
  readonly maxReleaseDbPerSec?: number | undefined
}

export interface StemRider {
  /** Advance the PI controller by `dtSec` seconds given `measuredLufs`, returning trim in dB. */
  readonly step: (measuredLufs: number, dtSec: number) => number
  /** Current gain trim in dB. */
  readonly gainDb: () => number
  /** Reset integrator and current gain trim to `0 dB`. */
  readonly reset: () => void
}

const finiteOr = (value: number | undefined, fallback: number): number =>
  value !== undefined && Number.isFinite(value) ? value : fallback

/**
 * Deterministic, BIBO-stable, clamped PI loudness-tracking stem rider:
 * - Deadband prevents micro-chatter around `targetLufs`.
 * - Silence gate (`gateLufs`) freezes the integrator during rests (zero noise-floor pumping).
 * - Anti-windup prevents integrator saturation when clamped at `[-maxCutDb, +maxBoostDb]`.
 * - Asymmetric slew-rate limiting catches hot spikes quickly while releasing smoothly.
 */
export function createStemRider(options: StemRiderOptions = {}): StemRider {
  const targetLufs = finiteOr(options.targetLufs, -18)
  const maxBoostDb = Math.max(0, finiteOr(options.maxBoostDb, 4.5))
  const maxCutDb = Math.max(0, Math.abs(finiteOr(options.maxCutDb, 4.5)))
  const deadbandDb = Math.max(0, finiteOr(options.deadbandDb, 0.75))
  const kp = Math.max(0, finiteOr(options.kp, 0.35))
  const ki = Math.max(0, finiteOr(options.ki, 0.25))
  const gateLufs = finiteOr(options.gateLufs, -45)
  const maxAttack = Math.max(0.1, finiteOr(options.maxAttackDbPerSec, 4.0))
  const maxRelease = Math.max(0.1, finiteOr(options.maxReleaseDbPerSec, 1.5))

  let integral = 0
  let currentDb = 0

  const clampTrim = (db: number): number =>
    Math.max(-maxCutDb, Math.min(maxBoostDb, db))

  return {
    step(measuredLufs, dtSec) {
      if (
        !Number.isFinite(measuredLufs) ||
        !Number.isFinite(dtSec) ||
        dtSec <= 0 ||
        measuredLufs < gateLufs
      ) {
        return currentDb
      }

      const rawError = targetLufs - measuredLufs
      const absErr = Math.abs(rawError)
      const error =
        absErr <= deadbandDb ? 0 : rawError - Math.sign(rawError) * deadbandDb

      const tentative = kp * error + ki * integral
      const saturatedHigh = tentative >= maxBoostDb && error > 0
      const saturatedLow = tentative <= -maxCutDb && error < 0
      if (!saturatedHigh && !saturatedLow && ki > 0) {
        integral += error * dtSec
        const maxIntegral = maxBoostDb / ki
        const minIntegral = -maxCutDb / ki
        if (integral > maxIntegral) integral = maxIntegral
        if (integral < minIntegral) integral = minIntegral
      }

      const desiredDb = clampTrim(kp * error + ki * integral)
      const delta = desiredDb - currentDb
      if (delta < 0) {
        currentDb += Math.max(delta, -maxAttack * dtSec)
      } else {
        currentDb += Math.min(delta, maxRelease * dtSec)
      }
      currentDb = clampTrim(currentDb)
      return currentDb
    },
    gainDb() {
      return currentDb
    },
    reset() {
      integral = 0
      currentDb = 0
    },
  }
}
