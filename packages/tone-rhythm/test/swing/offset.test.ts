import { describe, expect, it } from 'vite-plus/test'
import {
  applySwing,
  getSwingPositions,
  swingOffset,
} from '../../src/swing/offset.js'
import type { RhythmStep } from '../../src/types.js'

describe('getSwingPositions', () => {
  it('returns [2, 6, 10, 14] for 16th notes', () => {
    expect(getSwingPositions(16)).toEqual([2, 6, 10, 14])
  })

  it('returns [1, 3, 5, 7] for 8th notes', () => {
    expect(getSwingPositions(8)).toEqual([1, 3, 5, 7])
  })

  it('defaults to 16th notes', () => {
    expect(getSwingPositions()).toEqual([2, 6, 10, 14])
  })
})

describe('swingOffset', () => {
  it('returns 0 for non-swing positions', () => {
    expect(swingOffset(0, 0.5)).toBe(0)
    expect(swingOffset(4, 0.5)).toBe(0)
    expect(swingOffset(8, 0.5)).toBe(0)
    expect(swingOffset(12, 0.5)).toBe(0)
  })

  it('returns offset for swing positions', () => {
    // Swing positions: 2, 6, 10, 14
    expect(swingOffset(2, 0.5)).toBeGreaterThan(0)
    expect(swingOffset(6, 0.5)).toBeGreaterThan(0)
    expect(swingOffset(10, 0.5)).toBeGreaterThan(0)
    expect(swingOffset(14, 0.5)).toBeGreaterThan(0)
  })

  it('scales with swing amount', () => {
    const low = swingOffset(2, 0.25)
    const high = swingOffset(2, 0.75)
    expect(high).toBeGreaterThan(low)
  })

  it('returns 0 when amount is 0', () => {
    expect(swingOffset(2, 0)).toBe(0)
    expect(swingOffset(6, 0)).toBe(0)
  })

  it('returns max offset at amount 1', () => {
    // Full triplet swing = 1/3 of beat
    expect(swingOffset(2, 1)).toBeCloseTo(1 / 3, 5)
  })

  it('handles 8th note resolution', () => {
    // In 8th note mode, positions 1, 3, 5, 7 get swing
    expect(swingOffset(1, 0.5, 8)).toBeGreaterThan(0)
    expect(swingOffset(3, 0.5, 8)).toBeGreaterThan(0)
    expect(swingOffset(5, 0.5, 8)).toBeGreaterThan(0)
    expect(swingOffset(7, 0.5, 8)).toBeGreaterThan(0)

    // Non-swing positions in 8th mode
    expect(swingOffset(0, 0.5, 8)).toBe(0)
    expect(swingOffset(2, 0.5, 8)).toBe(0)
    expect(swingOffset(4, 0.5, 8)).toBe(0)
  })

  it('returns 0 for negative amount', () => {
    expect(swingOffset(2, -0.5)).toBe(0)
  })

  it('handles wrapping for step > 15', () => {
    // Step 18 wraps to 2 (swing position)
    expect(swingOffset(18, 0.5)).toBeGreaterThan(0)
    // Step 16 wraps to 0 (not swing)
    expect(swingOffset(16, 0.5)).toBe(0)
  })
})

describe('applySwing', () => {
  it('shifts swing positions forward', () => {
    const rhythm: RhythmStep[] = [
      { step: 2, duration: 2, isStrong: false },
      { step: 6, duration: 2, isStrong: false },
    ]

    const swung = applySwing(rhythm, 1)
    expect(swung[0]?.step).toBeGreaterThan(2)
    expect(swung[1]?.step).toBeGreaterThan(6)
  })

  it('does not shift non-swing positions', () => {
    const rhythm: RhythmStep[] = [
      { step: 0, duration: 2, isStrong: true },
      { step: 4, duration: 2, isStrong: true },
    ]

    const swung = applySwing(rhythm, 1)
    expect(swung[0]?.step).toBe(0)
    expect(swung[1]?.step).toBe(4)
  })

  it('returns unchanged when amount is 0', () => {
    const rhythm: RhythmStep[] = [{ step: 2, duration: 2, isStrong: false }]

    const swung = applySwing(rhythm, 0)
    expect(swung[0]?.step).toBe(2)
  })

  it('preserves other properties', () => {
    const rhythm: RhythmStep[] = [
      { step: 2, duration: 3, isStrong: false, isRest: true },
    ]

    const swung = applySwing(rhythm, 0.5)
    expect(swung[0]?.duration).toBe(3)
    expect(swung[0]?.isStrong).toBe(false)
    expect(swung[0]?.isRest).toBe(true)
  })

  it('does not mutate original array', () => {
    const rhythm: RhythmStep[] = [{ step: 2, duration: 2, isStrong: false }]
    const original = rhythm[0]?.step

    applySwing(rhythm, 0.5)
    expect(rhythm[0]?.step).toBe(original)
  })

  it('handles empty array', () => {
    const swung = applySwing([], 0.5)
    expect(swung).toEqual([])
  })

  it('handles mixed swing and non-swing positions', () => {
    const rhythm: RhythmStep[] = [
      { step: 0, duration: 2, isStrong: true }, // Not swung
      { step: 2, duration: 2, isStrong: false }, // Swung
      { step: 4, duration: 2, isStrong: true }, // Not swung
      { step: 6, duration: 2, isStrong: false }, // Swung
    ]

    const swung = applySwing(rhythm, 0.5)
    expect(swung[0]?.step).toBe(0)
    expect(swung[1]?.step).toBeGreaterThan(2)
    expect(swung[2]?.step).toBe(4)
    expect(swung[3]?.step).toBeGreaterThan(6)
  })
})
