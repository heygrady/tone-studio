import type { Sound } from '@heygrady/tone-session'

/**
 * How strong each frequency is in a piece of sound, on both sides together. The
 * result has half as many values as the piece has samples, which is a power of
 * two. Value `i` belongs to `i * sampleRate / size` Hz. A sine at full scale on
 * both sides gives 1.
 */
export function createSpectrum(size: number) {
  const window = Float64Array.from(
    { length: size },
    (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / size)
  )
  const cos = Float64Array.from({ length: size / 2 }, (_, i) =>
    Math.cos((-2 * Math.PI * i) / size)
  )
  const sin = Float64Array.from({ length: size / 2 }, (_, i) =>
    Math.sin((-2 * Math.PI * i) / size)
  )
  const reversed = new Uint32Array(size)
  for (let i = 1; i < size; i++) {
    reversed[i] = ((reversed[i >> 1] ?? 0) >> 1) | (i & 1 ? size >> 1 : 0)
  }
  const re = new Float64Array(size)
  const im = new Float64Array(size)

  /** Samples before the start and past the end count as silence. */
  return ({ left, right }: Sound, from: number): Float32Array => {
    // Two sides for the price of one: they go in as one complex number, and
    // their strengths can be taken apart again at the end.
    for (let i = 0; i < size; i++) {
      const at = reversed[i] ?? 0
      const weight = window[at] ?? 0
      re[i] = (left[from + at] ?? 0) * weight
      im[i] = (right[from + at] ?? 0) * weight
    }
    for (let half = 1; half < size; half *= 2) {
      const step = size / (2 * half)
      for (let k = 0; k < half; k++) {
        const c = cos[k * step] ?? 0
        const s = sin[k * step] ?? 0
        for (let a = k; a < size; a += 2 * half) {
          const b = a + half
          const x = re[b] ?? 0
          const y = im[b] ?? 0
          const tx = x * c - y * s
          const ty = x * s + y * c
          const ax = re[a] ?? 0
          const ay = im[a] ?? 0
          re[b] = ax - tx
          im[b] = ay - ty
          re[a] = ax + tx
          im[a] = ay + ty
        }
      }
    }
    const result = new Float32Array(size / 2)
    for (let i = 0; i < size / 2; i++) {
      const other = (size - i) % size
      const both =
        (re[i] ?? 0) ** 2 +
        (im[i] ?? 0) ** 2 +
        (re[other] ?? 0) ** 2 +
        (im[other] ?? 0) ** 2
      result[i] = (Math.sqrt(both) * 2) / size
    }
    return result
  }
}
