const SAMPLE_RATE = 44_100

const slice = (samples: Float32Array, from: number, to: number) =>
  samples.subarray(Math.round(from * SAMPLE_RATE), Math.round(to * SAMPLE_RATE))

/** Loudest sample between two times in seconds. */
export const peak = (samples: Float32Array, from: number, to: number) =>
  slice(samples, from, to).reduce((max, x) => Math.max(max, Math.abs(x)), 0)

/** Average loudness between two times in seconds. */
export const rms = (samples: Float32Array, from: number, to: number) => {
  const part = slice(samples, from, to)
  return Math.sqrt(part.reduce((sum, x) => sum + x * x, 0) / part.length)
}

export const dB = (ratio: number) => 20 * Math.log10(ratio)

/** Biggest jump between neighbouring samples. A click is a jump. */
export const biggestStep = (samples: Float32Array, from: number, to: number) =>
  slice(samples, from, to).reduce(
    (max, x, i, all) => Math.max(max, Math.abs(x - (all[i - 1] ?? x))),
    0
  )

/** When sound is first heard, in seconds. */
export const onset = (samples: Float32Array) =>
  samples.findIndex((x) => Math.abs(x) > 0.001) / SAMPLE_RATE

/** The pitch in Hz of the first whole wave after a time in seconds. */
export const pitchAt = (
  samples: Float32Array,
  time: number,
  sampleRate = SAMPLE_RATE
) => {
  const rises: number[] = []
  for (
    let i = Math.ceil(time * sampleRate);
    rises.length < 2 && i < samples.length;
    i++
  ) {
    const [before, after] = [samples[i - 1] ?? 0, samples[i] ?? 0]
    if (before < 0 && after >= 0) rises.push(i - after / (after - before))
  }
  const [first = Number.NaN, second = Number.NaN] = rises
  return sampleRate / (second - first)
}
