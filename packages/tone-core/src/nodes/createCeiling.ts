import * as Tone from 'tone'

/** Below this share of the ceiling, sound passes through unchanged. */
const KNEE = 0.7

/** Points in the curve. An odd count puts one point exactly on silence. */
const CURVE_LENGTH = 4097

/**
 * A node that never lets a sample past `level` (dBFS). It rounds off peaks
 * instead of cutting them, and adds no delay.
 */
export function createCeiling(level = -1): Tone.WaveShaper {
  const ceiling = Tone.dbToGain(level)
  const knee = ceiling * KNEE
  const room = ceiling - knee
  return new Tone.WaveShaper((sample) => {
    const size = Math.abs(sample)
    if (size <= knee) return sample
    return Math.sign(sample) * (knee + room * Math.tanh((size - knee) / room))
  }, CURVE_LENGTH)
}
