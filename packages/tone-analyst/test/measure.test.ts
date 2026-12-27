/** Measures sounds for which the right numbers are known. */
import { expect, it } from 'vite-plus/test'
import { measure, SILENCE, truePeakOf } from '../src/index.js'

const RATE = 44_100

/** A sine for some seconds, at a level in dBFS. */
const sine = (hz: number, dBFS: number, seconds = 2) =>
  Float32Array.from(
    { length: seconds * RATE },
    (_, i) => 10 ** (dBFS / 20) * Math.sin((2 * Math.PI * hz * i) / RATE)
  )
const mono = (samples: Float32Array) => ({ left: samples, right: samples })
const inARow = (...parts: Float32Array[]) =>
  Float32Array.from(parts.flatMap((part) => [...part]))

it('finds the loudness that the standard asks for', () => {
  // Cases 1 and 3 of EBU Tech 3341.
  expect(measure(mono(sine(1000, -23, 20)), RATE).loudness).toBe(-23)
  const withQuietEnds = inARow(
    sine(1000, -36, 10),
    sine(1000, -23, 60),
    sine(1000, -36, 10)
  )
  expect(measure(mono(withQuietEnds), RATE)).toMatchObject({
    loudness: -23,
    loudest: -23,
    peak: -23,
  })
})

it('hears one side as 3 dB quieter than two, and a low tone as quieter', () => {
  const tone = sine(1000, -20)
  const silent = new Float32Array(tone.length)

  expect(measure({ left: tone, right: silent }, RATE).loudness).toBe(-23)
  expect(measure(mono(sine(40, -20)), RATE).loudness).toBeLessThan(-24)
})

it.each([
  ['low', 100],
  ['middle', 700],
  ['high', 5000],
] as const)('finds a %s sound in its range', (range, hz) => {
  const { low, middle, high } = measure(mono(sine(hz, -12)), RATE)
  const ranges = { low, middle, high }

  expect(ranges[range]).toBe(0)
  for (const [other, level] of Object.entries(ranges)) {
    if (other !== range) expect(level).toBeLessThan(-30)
  }
})

it('knows mono from wide, and left from right', () => {
  const [tone, other] = [sine(500, -12), sine(740, -12)]

  expect(measure(mono(tone), RATE)).toMatchObject({ width: 0, lean: 0 })
  expect(measure({ left: tone, right: other }, RATE).width).toBeCloseTo(50, 0)
  expect(measure({ left: sine(500, -18), right: tone }, RATE).lean).toBe(6)
})

it('has a number for silence too', () => {
  expect(measure(mono(new Float32Array(1000)), RATE)).toEqual({
    loudness: SILENCE,
    loudest: SILENCE,
    peak: SILENCE,
    low: SILENCE,
    middle: SILENCE,
    high: SILENCE,
    width: 0,
    lean: 0,
  })
})

it('detects inter-sample overshoot with 4x oversampled truePeakOf', () => {
  // Alternating fs/4 samples offset by pi/4 sit at +/-0.707 while the true peak reaches 1.0 (0 dBTP).
  const len = 400
  const samples = Float32Array.from({ length: len }, (_, i) =>
    Math.sin((Math.PI / 2) * i + Math.PI / 4)
  )
  const samplePeakDb = measure(mono(samples), RATE).peak
  const truePeakDb = truePeakOf(mono(samples))

  expect(samplePeakDb).toBeCloseTo(-3.01, 1)
  expect(truePeakDb).toBeGreaterThan(samplePeakDb + 1.5)
  expect(truePeakOf(mono(new Float32Array(100)))).toBe(SILENCE)
})
