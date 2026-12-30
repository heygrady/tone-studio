import { normalizeBufferToRms } from '@heygrady/tone-core'
import { Rng } from '@heygrady/tone-math'
import type { Drum, DrumLayer } from '../profiles/types.js'

/** The squares of a cymbal, beside the lowest one. They never fit together. */
const METAL = [1, 1.483, 1.932, 2.546, 2.63, 3.897]
/** Nobody hears more of a sound than this many times its decay: -60 dB. */
const HEARD = 6.9
/** A drum never lasts longer, in seconds. */
const LONGEST = 4
/** Seconds that a gate takes to close, and that the end takes, to not click. */
const CLOSING = 0.02
/**
 * Internal 25ms active-window RMS reference (dBFS) for a drum with `level: 0`.
 * Normalizing by active-window RMS instead of peak gives sine kicks (`~2 dB`
 * crest) and metallic/noise cymbals, hats, rims, and shakers (`~8–12 dB` crest)
 * identical perceptual meaning for `drum.level` across every kit.
 */
const DRUM_REFERENCE_RMS_DBFS = -6.0
/** 25ms window = one full 40 Hz kick cycle, yet tight enough for hats/rims. */
const RMS_WINDOW_SEC = 0.025

type Filter = (sample: number) => number

/** A filter with two poles, without resonance. */
function makeFilter(type: 'above' | 'below', hz: number, rate: number): Filter {
  const g = Math.tan((Math.PI * hz) / rate)
  const a1 = 1 / (1 + g * (g + Math.SQRT2))
  let [low, band] = [0, 0]
  return (sample) => {
    const v3 = sample - low
    const v1 = a1 * (band + g * v3)
    const v2 = low + g * v1
    band = 2 * v1 - band
    low = 2 * v2 - low
    return type === 'below' ? v2 : sample - Math.SQRT2 * v1 - v2
  }
}

function makeSource(
  source: DrumLayer['source'],
  rate: number,
  rng: Rng
): (time: number) => number {
  if (source === 'noise') return () => rng.next() * 2 - 1
  if ('metal' in source) {
    const waves = METAL.map((ratio) => ({
      step: (ratio * source.metal) / rate,
      phase: rng.next(),
    }))
    return () => {
      let sum = 0
      for (const wave of waves) {
        wave.phase = (wave.phase + wave.step) % 1
        sum += wave.phase < 0.5 ? 1 : -1
      }
      return sum / waves.length
    }
  }
  const [from, to] = source.sine
  let phase = 0
  return (time) => {
    phase += (to + (from - to) * Math.exp(-time / source.fall)) / rate
    return Math.sin(2 * Math.PI * phase)
  }
}

const lengthOf = ({ decay, wait = 0, gate = Infinity }: DrumLayer) =>
  wait + Math.min(decay * HEARD, gate + CLOSING * HEARD)

/**
 * Works out the samples of a drum. The same drum always gives the same ones.
 *
 * @param rate - Samples in a second
 * @param longer - 2 makes it decay for twice as long
 */
export function makeDrum(drum: Drum, rate: number, longer = 1): Float32Array {
  const layers = drum.layers.map((layer) => ({
    ...layer,
    decay: layer.decay * longer,
    ...(layer.gate !== undefined && { gate: layer.gate * longer }),
  }))
  const seconds = Math.min(LONGEST, Math.max(...layers.map(lengthOf)))
  const samples = new Float32Array(Math.ceil(seconds * rate))
  const rng = new Rng('drums')

  for (const layer of layers) {
    const { level, decay, wait = 0, gate = Infinity, above, below } = layer
    const sound = makeSource(layer.source, rate, rng)
    const filters = [
      above !== undefined && makeFilter('above', above, rate),
      below !== undefined && makeFilter('below', below, rate),
    ].filter((filter) => filter !== false)
    const end = Math.min(samples.length, Math.ceil(lengthOf(layer) * rate))
    for (let i = Math.round(wait * rate); i < end; i++) {
      const time = i / rate - wait
      let sample = sound(time)
      for (const filter of filters) sample = filter(sample)
      let strength = level * Math.exp(-time / decay)
      if (time > gate) strength *= Math.exp((gate - time) / CLOSING)
      samples[i] = (samples[i] ?? 0) + sample * strength
    }
  }

  const { drive = 0 } = drum
  for (const [i, sample] of samples.entries()) {
    samples[i] = drive > 0 ? Math.tanh(sample * drive) : sample
  }
  const windowSamples = Math.max(
    1,
    Math.min(samples.length, Math.round(rate * RMS_WINDOW_SEC))
  )
  const normalized = normalizeBufferToRms(
    samples,
    DRUM_REFERENCE_RMS_DBFS + drum.level,
    {
      windowSamples,
      ceilingDb: -0.3,
      softClip: true,
    }
  )
  const fade = CLOSING * rate
  for (let i = 0; i < normalized.length; i++) {
    normalized[i] =
      (normalized[i] ?? 0) * Math.min(1, (normalized.length - i) / fade)
  }
  return normalized
}
