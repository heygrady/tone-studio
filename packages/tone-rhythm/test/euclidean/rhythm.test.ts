import { describe, expect, it } from 'vite-plus/test'

import {
  calculateRhythmDensity,
  densityToEuclideanParams,
  euclidean,
  euclideanParamsToRhythm,
  euclideanToRhythmSteps,
  euclideanToSteps,
  rotateRhythm,
} from '../../src/euclidean/bjorklund.js'
import type { RhythmStep } from '../../src/types.js'

describe('euclideanToSteps', () => {
  it('converts pattern to step indices', () => {
    // E(3,8) = [true, false, false, true, false, false, true, false]
    // Indices: 0, 3, 6
    const steps = euclideanToSteps(3, 8)
    expect(steps).toHaveLength(3)
    expect(steps).toContain(0)
    expect(steps).toContain(3)
    expect(steps).toContain(6)
  })

  it('returns empty array for 0 hits', () => {
    expect(euclideanToSteps(0, 8)).toEqual([])
  })

  it('returns all indices for full pattern', () => {
    expect(euclideanToSteps(8, 8)).toEqual([0, 1, 2, 3, 4, 5, 6, 7])
  })
})

describe('euclideanToRhythmSteps', () => {
  it('converts boolean pattern to RhythmStep array', () => {
    const pattern = [true, false, false, true]
    const steps = euclideanToRhythmSteps(pattern)
    expect(steps).toHaveLength(2)
    expect(steps[0]?.step).toBe(0)
    expect(steps[1]?.step).toBe(3)
  })

  it('marks strong beats correctly', () => {
    const pattern = euclidean(4, 16)
    const steps = euclideanToRhythmSteps(pattern)
    // Steps 0, 4, 8, 12 should be strong (quarter note positions)
    for (const s of steps) {
      expect(s.isStrong).toBe(s.step % 4 === 0)
    }
  })

  it('uses default duration of 1', () => {
    const pattern = [true, false, true]
    const steps = euclideanToRhythmSteps(pattern)
    for (const step of steps) {
      expect(step.duration).toBe(1)
    }
  })

  it('uses custom duration when provided', () => {
    const pattern = [true, false, true]
    const steps = euclideanToRhythmSteps(pattern, 2)
    for (const step of steps) {
      expect(step.duration).toBe(2)
    }
  })

  it('returns empty array for empty pattern', () => {
    expect(euclideanToRhythmSteps([])).toEqual([])
  })
})

describe('euclideanParamsToRhythm', () => {
  it('creates RhythmStep array from params', () => {
    const params = { k: 3, n: 8, rotation: 0 }
    const steps = euclideanParamsToRhythm(params)
    expect(steps).toHaveLength(3)
  })

  it('handles rotation in params', () => {
    const noRotation = euclideanParamsToRhythm({ k: 3, n: 8 })
    const withRotation = euclideanParamsToRhythm({ k: 3, n: 8, rotation: 1 })

    // Should have different step positions
    expect(noRotation[0]?.step).not.toBe(withRotation[0]?.step)
  })

  it('scales pattern to stepsPerBar', () => {
    // E(2,4) scaled to 16 steps
    // E(2,4) produces [true, false, true, false] (hits at 0, 2)
    // Scaled to 16: positions 0 and 2 become 0*4=0 and 2*4=8
    const steps = euclideanParamsToRhythm({ k: 2, n: 4 }, 16)

    expect(steps).toHaveLength(2)
    expect(steps[0]?.step).toBe(0)
    expect(steps[1]?.step).toBe(8)
  })
})

describe('rotateRhythm', () => {
  it('rotates step positions', () => {
    const steps: RhythmStep[] = [
      { step: 0, duration: 2, isStrong: true },
      { step: 4, duration: 2, isStrong: true },
    ]
    const rotated = rotateRhythm(steps, 2)
    expect(rotated[0]?.step).toBe(2)
    expect(rotated[1]?.step).toBe(6)
  })

  it('wraps around bar boundary', () => {
    const steps: RhythmStep[] = [{ step: 14, duration: 2, isStrong: false }]
    const rotated = rotateRhythm(steps, 4)
    expect(rotated[0]?.step).toBe(2)
  })

  it('handles negative rotation', () => {
    const steps: RhythmStep[] = [{ step: 2, duration: 1, isStrong: false }]
    const rotated = rotateRhythm(steps, -4)
    expect(rotated[0]?.step).toBe(14)
  })

  it('updates isStrong based on new position', () => {
    const steps: RhythmStep[] = [{ step: 1, duration: 1, isStrong: false }]
    // Rotate to position 4, which is a strong beat
    const rotated = rotateRhythm(steps, 3)
    expect(rotated[0]?.step).toBe(4)
    expect(rotated[0]?.isStrong).toBe(true)
  })

  it('handles custom stepsPerBar', () => {
    const steps: RhythmStep[] = [{ step: 6, duration: 1, isStrong: false }]
    const rotated = rotateRhythm(steps, 3, 8)
    // 6 + 3 = 9, 9 % 8 = 1
    expect(rotated[0]?.step).toBe(1)
  })
})

describe('calculateRhythmDensity', () => {
  it('returns 1 for full bar', () => {
    const steps = Array.from({ length: 16 }, (_, i) => ({
      step: i,
      duration: 1,
      isStrong: false,
    }))
    expect(calculateRhythmDensity(steps)).toBe(1)
  })

  it('returns 0.5 for half-filled bar', () => {
    const steps = Array.from({ length: 8 }, (_, i) => ({
      step: i * 2,
      duration: 1,
      isStrong: false,
    }))
    expect(calculateRhythmDensity(steps)).toBe(0.5)
  })

  it('returns 0 for empty rhythm', () => {
    expect(calculateRhythmDensity([])).toBe(0)
  })

  it('handles custom stepsPerBar', () => {
    const steps = [{ step: 0, duration: 1, isStrong: false }]
    expect(calculateRhythmDensity(steps, 4)).toBe(0.25)
  })

  it('handles invalid stepsPerBar', () => {
    const steps = [{ step: 0, duration: 1, isStrong: false }]
    expect(calculateRhythmDensity(steps, 0)).toBe(0)
  })
})

describe('densityToEuclideanParams', () => {
  it('returns params matching target density', () => {
    const params = densityToEuclideanParams(0.5, 16)
    expect(params.k).toBe(8)
    expect(params.n).toBe(16)
  })

  it('clamps to minimum 1 hit', () => {
    const low = densityToEuclideanParams(0)
    expect(low.k).toBe(1)
  })

  it('clamps to maximum n-1 hits', () => {
    const high = densityToEuclideanParams(1)
    expect(high.k).toBe(15)
    expect(high.n).toBe(16)
  })

  it('rounds to nearest integer', () => {
    const params = densityToEuclideanParams(0.3, 16)
    // 0.3 * 16 = 4.8, rounds to 5
    expect(params.k).toBe(5)
  })

  it('sets rotation to 0', () => {
    const params = densityToEuclideanParams(0.5)
    expect(params.rotation).toBe(0)
  })

  it('handles density > 1', () => {
    const params = densityToEuclideanParams(1.5, 16)
    expect(params.k).toBe(15)
  })

  it('handles density < 0', () => {
    const params = densityToEuclideanParams(-0.5, 16)
    expect(params.k).toBe(1)
  })
})
