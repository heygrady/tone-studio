import type { Sound } from '@heygrady/tone-session'
import { createSpectrum } from './fft.js'

/** As good as silent. Used where the exact value would be minus infinity. */
export const SILENCE = -120

/** What can be said about a sound in numbers. */
export interface Measures {
  /** How loud a person finds all of it, in LUFS. Pauses do not count */
  loudness: number
  /** The loudest 0.4 seconds, in LUFS */
  loudest: number
  /** The highest sample, in dBFS */
  peak: number
  /** How far each range is below the whole sound, in dB */
  low: number
  middle: number
  high: number
  /** 0 is mono, 50 is two different sounds left and right, in percent */
  width: number
  /** How much louder the right side is than the left, in dB */
  lean: number
}

/** Low ends here, and high starts here, in Hz. */
export const [LOW, HIGH] = [200, 2000]

const dB = (power: number) => Math.max(SILENCE, 10 * Math.log10(power))
const power = (samples: Float32Array | Float64Array) => {
  let sum = 0
  for (const sample of samples) sum += sample * sample
  return sum / Math.max(1, samples.length)
}

const average = (values: number[]) =>
  values.reduce((sum, value) => sum + value, 0) / Math.max(1, values.length)

/** The highest sample, in dBFS. */
export function peakOf({ left, right }: Sound): number {
  let peak = 0
  for (const samples of [left, right]) {
    for (const sample of samples) peak = Math.max(peak, Math.abs(sample))
  }
  return dB(peak * peak)
}

/**
 * 4x oversampled True Peak estimate (ITU-R BS.1770 / EBU R128 style) using
 * Catmull-Rom cubic interpolation between adjacent samples, in dBTP.
 */
export function truePeakOf({ left, right }: Sound): number {
  let peak = 0
  for (const samples of [left, right]) {
    const len = samples.length
    for (let i = 0; i < len; i++) {
      const p1 = samples[i] ?? 0
      peak = Math.max(peak, Math.abs(p1))
      if (i + 1 >= len) continue
      const p0 = samples[Math.max(0, i - 1)] ?? 0
      const p2 = samples[i + 1] ?? 0
      const p3 = samples[Math.min(len - 1, i + 2)] ?? 0
      for (const t of [0.25, 0.5, 0.75] as const) {
        const t2 = t * t
        const t3 = t2 * t
        const interp =
          0.5 *
          (2 * p1 +
            (-p0 + p2) * t +
            (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 +
            (-p0 + 3 * p1 - 3 * p2 + p3) * t3)
        peak = Math.max(peak, Math.abs(interp))
      }
    }
  }
  return dB(peak * peak)
}

/** A filter with two poles, as `[b0, b1, b2, a1, a2]`. */
type Filter = readonly [number, number, number, number, number]

/**
 * How well people hear each frequency, from ITU-R BS.1770: first the head, which
 * lifts the highs, then less of the lows. The standard has values for 48 kHz
 * only. These are the formulas behind them.
 */
function weighting(sampleRate: number): readonly [Filter, Filter] {
  const head = () => {
    const k = Math.tan((Math.PI * 1681.974450955533) / sampleRate)
    const q = 0.7071752369554196
    const lift = 10 ** (3.999843853973347 / 20)
    const middle = lift ** 0.4996667741545416
    const a0 = 1 + k / q + k * k
    return [
      (lift + (middle * k) / q + k * k) / a0,
      (2 * (k * k - lift)) / a0,
      (lift - (middle * k) / q + k * k) / a0,
      (2 * (k * k - 1)) / a0,
      (1 - k / q + k * k) / a0,
    ] as const
  }
  const lessLow = () => {
    const k = Math.tan((Math.PI * 38.13547087602444) / sampleRate)
    const q = 0.5003270373238773
    const a0 = 1 + k / q + k * k
    return [1, -2, 1, (2 * (k * k - 1)) / a0, (1 - k / q + k * k) / a0] as const
  }
  return [head(), lessLow()]
}

function applyFilter(
  samples: Float32Array | Float64Array,
  [b0, b1, b2, a1, a2]: Filter
): Float64Array {
  const result = new Float64Array(samples.length)
  let [x1, x2, y1, y2] = [0, 0, 0, 0]
  for (let i = 0; i < samples.length; i++) {
    const x = samples[i] ?? 0
    const y = b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2
    ;[x2, x1, y2, y1] = [x1, x, y1, y]
    result[i] = y
  }
  return result
}

/** The loudness of every 0.4 seconds, ten times a second, as power. */
function blocks({ left, right }: Sound, sampleRate: number): number[] {
  const [head, lessLow] = weighting(sampleRate)
  const sides = [left, right].map((side) =>
    applyFilter(applyFilter(side, head), lessLow)
  )
  const size = Math.round(sampleRate * 0.1)
  const short = Array.from({ length: Math.ceil(left.length / size) }, (_, i) =>
    sides.reduce(
      (sum, side) => sum + power(side.subarray(i * size, (i + 1) * size)),
      0
    )
  )
  return Array.from({ length: Math.max(1, short.length - 3) }, (_, i) =>
    average(short.slice(i, i + 4))
  )
}

const LUFS = -0.691

/** How loud it is at each moment, in LUFS: ten values for every second. */
export const loudnessOverTime = (sound: Sound, sampleRate: number): number[] =>
  blocks(sound, sampleRate).map((block) => LUFS + dB(block))

/** ITU-R BS.1770: the average, without what is far quieter than the rest. */
function integrated(loudness: number[]): number {
  const audible = loudness.filter((block) => LUFS + dB(block) > -70)
  const gate = average(audible) / 10
  return LUFS + dB(average(audible.filter((block) => block > gate)))
}

function ranges(sound: Sound, sampleRate: number) {
  const size = 8192
  const spectrum = createSpectrum(size)
  const sums = { low: 0, middle: 0, high: 0 }
  for (let from = 0; from < sound.left.length; from += size / 2) {
    spectrum(sound, from).forEach((strength, i) => {
      const hz = (i * sampleRate) / size
      const range = hz < LOW ? 'low' : hz < HIGH ? 'middle' : 'high'
      sums[range] += strength * strength
    })
  }
  const all = sums.low + sums.middle + sums.high
  const share = (sum: number) => (all === 0 ? SILENCE : dB(sum / all))
  return {
    low: share(sums.low),
    middle: share(sums.middle),
    high: share(sums.high),
  }
}

/** To one digit after the point. More of them would only distract. */
export const rounded = (value: number) => Math.round(value * 10) / 10 || 0

/** Measures a sound. The same sound always gives the same numbers. */
export function measure(sound: Sound, sampleRate: number): Measures {
  const { left, right } = sound
  const loudness = blocks(sound, sampleRate)
  const middle = power(left.map((x, i) => (x + (right[i] ?? 0)) / 2))
  const side = power(left.map((x, i) => (x - (right[i] ?? 0)) / 2))
  const all = {
    loudness: Math.max(SILENCE, integrated(loudness)),
    loudest: Math.max(SILENCE, LUFS + dB(Math.max(...loudness))),
    peak: peakOf(sound),
    ...ranges(sound, sampleRate),
    width: middle + side === 0 ? 0 : (100 * side) / (middle + side),
    lean: dB(power(right)) - dB(power(left)),
  }
  return Object.fromEntries(
    Object.entries(all).map(([name, value]) => [name, rounded(value)])
  ) as unknown as Measures
}

/** Four-band spectral energy balance relative to total power (in dB). */
export interface Spectral4 {
  readonly sub: number
  readonly lowMid: number
  readonly presence: number
  readonly air: number
}

/** Measure 4-band spectral balance: sub (<120Hz), lowMid (120-500Hz), presence (500-5kHz), air (>5kHz). */
export function spectral4Of(sound: Sound, sampleRate: number): Spectral4 {
  const size = 8192
  const spectrum = createSpectrum(size)
  const sums = { sub: 0, lowMid: 0, presence: 0, air: 0 }
  for (let from = 0; from < sound.left.length; from += size / 2) {
    spectrum(sound, from).forEach((strength, i) => {
      const hz = (i * sampleRate) / size
      const band =
        hz < 120 ? 'sub' : hz < 500 ? 'lowMid' : hz < 5000 ? 'presence' : 'air'
      sums[band] += strength * strength
    })
  }
  const all = sums.sub + sums.lowMid + sums.presence + sums.air
  const share = (sum: number) => (all === 0 ? SILENCE : rounded(dB(sum / all)))
  return {
    sub: share(sums.sub),
    lowMid: share(sums.lowMid),
    presence: share(sums.presence),
    air: share(sums.air),
  }
}

function lowpass120(sampleRate: number): Filter {
  const k = Math.tan((Math.PI * 120) / sampleRate)
  const q = Math.SQRT1_2
  const a0 = 1 + k / q + k * k
  const k2 = k * k
  return [
    k2 / a0,
    (2 * k2) / a0,
    k2 / a0,
    (2 * (k2 - 1)) / a0,
    (1 - k / q + k2) / a0,
  ]
}

/**
 * Stereo L/R correlation strictly below 120 Hz (`-1` inverted, `0` uncorrelated/silent, `+1` mono).
 */
export function subMonoCorrOf(
  { left, right }: Sound,
  sampleRate: number
): number {
  const filter = lowpass120(sampleRate)
  const subL = applyFilter(left, filter)
  const subR = applyFilter(right, filter)
  let sumLR = 0
  let sumLL = 0
  let sumRR = 0
  for (let i = 0; i < subL.length; i++) {
    const l = subL[i] ?? 0
    const r = subR[i] ?? 0
    sumLR += l * r
    sumLL += l * l
    sumRR += r * r
  }
  const denom = Math.sqrt(sumLL * sumRR)
  if (denom <= 1e-12) return 0
  return Math.round((sumLR / denom) * 1000) / 1000
}

/** Crest factor estimate (`truePeakOf - integrated loudness`), in dB. */
export function crestDbOf(sound: Sound, sampleRate: number): number {
  const tp = truePeakOf(sound)
  const lufs = Math.max(SILENCE, integrated(blocks(sound, sampleRate)))
  return rounded(tp - lufs)
}
