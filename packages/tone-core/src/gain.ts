/**
 * Shared studio gain-staging contract:
 * - `-18 dBFS` nominal RMS (`+4 dBu` operating standard)
 * - Canonical MIDI velocity-to-gain curves normalized strictly by `/ 127`
 * - Peak / RMS measurement and RMS normalization with smooth ceiling protection
 */

/** Studio `+4 dBu` / `-18 dBFS` nominal RMS operating level. */
export const NOMINAL_RMS_DBFS = -18

/** Canonical MIDI velocity response curves across instrument families. */
export type VelocityCurve = 'melodic' | 'percussive' | 'fx'

/** Power exponents per velocity curve (`(loudness / 127) ** exponent`). */
const VELOCITY_EXPONENTS: Readonly<Record<VelocityCurve, number>> = {
  melodic: 1.0,
  percussive: 1.6,
  fx: 1.4,
}

/**
 * Convert MIDI loudness (`0..127`) into linear amplitude (`0..1`).
 *
 * Always normalizes by `/ 127` (clamped to `[0, 1]`) and applies the canonical
 * studio curve exponent:
 * - `'melodic'` (default): `1.0` (linear)
 * - `'percussive'`: `1.6` (wider dynamic range for drums & hits)
 * - `'fx'`: `1.4` (expressive transition sweeps & impacts)
 */
export function velocityToGain(
  loudness: number,
  curve: VelocityCurve = 'melodic'
): number {
  if (!Number.isFinite(loudness) || loudness <= 0) return 0
  const norm = Math.min(1, loudness / 127)
  const exp = VELOCITY_EXPONENTS[curve]
  return exp === 1 ? norm : norm ** exp
}

/**
 * Measure the peak amplitude of a mono PCM buffer in dBFS.
 * Returns `-Infinity` for an empty or all-zero buffer.
 */
export function measureBufferPeakDb(samples: Float32Array): number {
  const len = samples.length
  if (len === 0) return Number.NEGATIVE_INFINITY
  let peak = 0
  for (let i = 0; i < len; i++) {
    const abs = Math.abs(samples[i] ?? 0)
    if (abs > peak) peak = abs
  }
  return peak > 0 ? 20 * Math.log10(peak) : Number.NEGATIVE_INFINITY
}

/**
 * Measure the RMS level of a mono PCM buffer in dBFS.
 *
 * - When `windowSamples` is omitted (or `>= samples.length`), measures full-buffer RMS.
 * - When `windowSamples` is positive and `< samples.length`, computes the maximum
 *   sliding-window RMS (active-window RMS) in `O(N)` time so envelope-shaped
 *   sounds (booms, risers, swells) are measured over their active peak window.
 *
 * Returns `-Infinity` for an empty or all-zero buffer.
 */
export function measureBufferRmsDb(
  samples: Float32Array,
  windowSamples?: number
): number {
  const len = samples.length
  if (len === 0) return Number.NEGATIVE_INFINITY

  const win =
    windowSamples !== undefined &&
    Number.isFinite(windowSamples) &&
    windowSamples > 0
      ? Math.min(len, Math.max(1, Math.round(windowSamples)))
      : len

  if (win >= len) {
    let sumSq = 0
    for (let i = 0; i < len; i++) {
      const s = samples[i] ?? 0
      sumSq += s * s
    }
    const meanSq = sumSq / len
    return meanSq > 0 ? 10 * Math.log10(meanSq) : Number.NEGATIVE_INFINITY
  }

  let windowSum = 0
  for (let i = 0; i < win; i++) {
    const s = samples[i] ?? 0
    windowSum += s * s
  }
  let maxSum = windowSum
  for (let i = win; i < len; i++) {
    const enter = samples[i] ?? 0
    const exit = samples[i - win] ?? 0
    windowSum += enter * enter - exit * exit
    if (windowSum > maxSum) maxSum = windowSum
  }
  const meanSq = maxSum / win
  return meanSq > 0 ? 10 * Math.log10(meanSq) : Number.NEGATIVE_INFINITY
}

export interface NormalizeBufferToRmsOptions {
  /** Maximum allowed peak level in dBFS. Default `-1` (`-1 dBFS`). */
  readonly ceilingDb?: number | undefined
  /** Optional active-window size in samples passed to `measureBufferRmsDb`. */
  readonly windowSamples?: number | undefined
  /**
   * When `true` (default), applies a C¹-smooth `tanh` knee above `0.7 * ceiling`
   * so high-crest noise/FX buffers hit `targetRmsDb` without exceeding `ceilingDb`.
   * When `false`, limits linear gain strictly so peaks never exceed `ceilingDb`.
   */
  readonly softClip?: boolean | undefined
}

/**
 * Scale a mono PCM buffer to a perceived RMS target (`targetRmsDb`) with a
 * safety peak ceiling (`ceilingDb`, default `-1 dBFS`).
 *
 * Returns a new `Float32Array` without mutating the input buffer.
 */
export function normalizeBufferToRms(
  samples: Float32Array,
  targetRmsDb: number,
  options: NormalizeBufferToRmsOptions = {}
): Float32Array {
  const len = samples.length
  const out = new Float32Array(len)
  if (len === 0) return out

  const currentRmsDb = measureBufferRmsDb(samples, options.windowSamples)
  if (!Number.isFinite(currentRmsDb)) return out

  const ceilingDb = options.ceilingDb ?? -1
  const ceiling = 10 ** (ceilingDb / 20)
  const softClip = options.softClip ?? true
  const desiredGain = 10 ** ((targetRmsDb - currentRmsDb) / 20)

  if (!softClip) {
    let peak = 0
    for (let i = 0; i < len; i++) {
      const abs = Math.abs(samples[i] ?? 0)
      if (abs > peak) peak = abs
    }
    const maxLinearGain = peak > 0 ? ceiling / peak : desiredGain
    const gain = Math.min(desiredGain, maxLinearGain)
    for (let i = 0; i < len; i++) {
      out[i] = (samples[i] ?? 0) * gain
    }
    return out
  }

  // C¹-smooth knee soft clipper: 100% linear below `knee`, asymptotic to `ceiling`.
  // When peaks engage the knee, iterate up to 4 times so post-clip RMS hits `targetRmsDb`.
  const knee = ceiling * 0.7
  const headroom = ceiling - knee
  const maxDrive = desiredGain * 16
  let drive = desiredGain
  for (let pass = 0; pass < 4; pass++) {
    let clipped = false
    for (let i = 0; i < len; i++) {
      const scaled = (samples[i] ?? 0) * drive
      const abs = Math.abs(scaled)
      if (abs <= knee) {
        out[i] = scaled
      } else {
        clipped = true
        const shaped = knee + headroom * Math.tanh((abs - knee) / headroom)
        out[i] = scaled >= 0 ? shaped : -shaped
      }
    }
    if (!clipped || targetRmsDb >= ceilingDb) break
    const postRmsDb = measureBufferRmsDb(out, options.windowSamples)
    const errDb = targetRmsDb - postRmsDb
    if (!Number.isFinite(errDb) || Math.abs(errDb) <= 0.15) break
    const nextDrive = Math.min(maxDrive, drive * 10 ** (errDb / 20))
    if (nextDrive === drive) break
    drive = nextDrive
  }
  return out
}
