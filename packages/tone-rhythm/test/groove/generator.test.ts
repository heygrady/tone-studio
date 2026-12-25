import { describe, expect, it } from 'vite-plus/test'

import {
  applyGrooveToVelocity,
  blendGrooveSkeletons,
  ENERGY_POSITIONS,
  generateGrooveMatrix,
  generateGrooveSkeleton,
  SYNCOPATION_POSITIONS,
} from '../../src/groove/generator.js'

describe('generateGrooveSkeleton', () => {
  it('returns 16-step skeleton', () => {
    const skeleton = generateGrooveSkeleton({ energy: 0, syncopation: 0 })
    expect(skeleton.length).toBe(16)
  })

  it('preserves foundation at low energy', () => {
    const skeleton = generateGrooveSkeleton({ energy: 0, syncopation: 0 })
    expect(skeleton[0]).toBe(1.0)
    expect(skeleton[4]).toBe(1.0)
    expect(skeleton[8]).toBe(0.9)
    expect(skeleton[12]).toBe(1.0)
  })

  it('adds eighth notes at high energy', () => {
    const skeleton = generateGrooveSkeleton({ energy: 0.8, syncopation: 0 })
    for (const pos of ENERGY_POSITIONS) {
      expect(skeleton[pos]).toBeGreaterThan(0)
    }
  })

  it('does not add eighth notes at low energy', () => {
    const skeleton = generateGrooveSkeleton({ energy: 0.2, syncopation: 0 })
    for (const pos of ENERGY_POSITIONS) {
      expect(skeleton[pos]).toBe(0)
    }
  })

  it('adds syncopation accents', () => {
    const skeleton = generateGrooveSkeleton({ energy: 0, syncopation: 0.8 })
    for (const pos of SYNCOPATION_POSITIONS) {
      expect(skeleton[pos]).toBeGreaterThan(0)
    }
  })

  it('does not add syncopation at very low values', () => {
    const skeleton = generateGrooveSkeleton({ energy: 0, syncopation: 0.05 })
    // Below 0.1 threshold, syncopation positions stay at foundation (0)
    expect(skeleton[3]).toBe(0)
  })

  it('applies push logic at high syncopation', () => {
    const noSync = generateGrooveSkeleton({ energy: 0, syncopation: 0 })
    const highSync = generateGrooveSkeleton({ energy: 0, syncopation: 0.8 })

    // Strong beats should be reduced with push logic
    // But never below minimum
    expect(highSync[0]).toBeGreaterThanOrEqual(0.3)
    expect(highSync[4]).toBeLessThanOrEqual(Number(noSync[4]))
  })

  it('never drops strong beats below minimum', () => {
    const skeleton = generateGrooveSkeleton({ energy: 1, syncopation: 1 })
    for (let i = 0; i < 16; i += 4) {
      expect(skeleton[i]).toBeGreaterThanOrEqual(0.3)
    }
  })

  it('respects custom minStrongBeatWeight', () => {
    const skeleton = generateGrooveSkeleton(
      { energy: 1, syncopation: 1 },
      { minStrongBeatWeight: 0.5 }
    )
    for (let i = 0; i < 16; i += 4) {
      expect(skeleton[i]).toBeGreaterThanOrEqual(0.5)
    }
  })

  it('respects custom eighthNoteThreshold', () => {
    // With threshold 0.5, energy 0.4 should NOT add eighth notes
    const skeleton = generateGrooveSkeleton(
      { energy: 0.4, syncopation: 0 },
      { eighthNoteThreshold: 0.5 }
    )
    for (const pos of ENERGY_POSITIONS) {
      expect(skeleton[pos]).toBe(0)
    }

    // With threshold 0.3, energy 0.4 SHOULD add eighth notes
    const skeleton2 = generateGrooveSkeleton(
      { energy: 0.4, syncopation: 0 },
      { eighthNoteThreshold: 0.3 }
    )
    for (const pos of ENERGY_POSITIONS) {
      expect(skeleton2[pos]).toBeGreaterThan(0)
    }
  })

  it('eighth note weight increases with energy', () => {
    const lowEnergy = generateGrooveSkeleton({ energy: 0.4, syncopation: 0 })
    const highEnergy = generateGrooveSkeleton({ energy: 0.9, syncopation: 0 })

    // Higher energy = higher eighth note weight
    expect(highEnergy[2]).toBeGreaterThan(Number(lowEnergy[2]))
  })

  it('syncopation weight increases with syncopation level', () => {
    const lowSync = generateGrooveSkeleton({ energy: 0, syncopation: 0.2 })
    const highSync = generateGrooveSkeleton({ energy: 0, syncopation: 0.9 })

    // Higher syncopation = higher syncopation weight
    expect(highSync[3]).toBeGreaterThan(Number(lowSync[3]))
  })
})

describe('generateGrooveMatrix', () => {
  it('returns complete matrix', () => {
    const matrix = generateGrooveMatrix({ energy: 0.5, syncopation: 0.5 })
    expect(matrix.skeleton).toHaveLength(16)
    expect(matrix.swing).toBeGreaterThanOrEqual(0)
    expect(matrix.swing).toBeLessThanOrEqual(1)
    expect(matrix.syncopation).toBe(0.5)
    expect(matrix.ghosting).toBeGreaterThanOrEqual(0)
  })

  it('modulates swing with energy', () => {
    const lowEnergy = generateGrooveMatrix(
      { energy: 0.2, syncopation: 0 },
      { baseSwing: 0.5 }
    )
    const highEnergy = generateGrooveMatrix(
      { energy: 0.8, syncopation: 0 },
      { baseSwing: 0.5 }
    )
    // Higher energy = less swing
    expect(highEnergy.swing).toBeLessThan(lowEnergy.swing)
  })

  it('uses atmosphere for ghosting', () => {
    const matrix = generateGrooveMatrix({
      energy: 0.5,
      syncopation: 0.5,
      atmosphere: 0.7,
    })
    expect(matrix.ghosting).toBe(0.7)
  })

  it('defaults ghosting to 0.1 when no atmosphere', () => {
    const matrix = generateGrooveMatrix({ energy: 0.5, syncopation: 0.5 })
    expect(matrix.ghosting).toBe(0.1)
  })

  it('clamps ghosting to 0-1', () => {
    const matrix1 = generateGrooveMatrix({
      energy: 0.5,
      syncopation: 0.5,
      atmosphere: 1.5,
    })
    expect(matrix1.ghosting).toBe(1)

    const matrix2 = generateGrooveMatrix({
      energy: 0.5,
      syncopation: 0.5,
      atmosphere: -0.5,
    })
    expect(matrix2.ghosting).toBe(0)
  })

  it('swing is 0 when baseSwing is 0', () => {
    const matrix = generateGrooveMatrix(
      { energy: 0.5, syncopation: 0.5 },
      { baseSwing: 0 }
    )
    expect(matrix.swing).toBe(0)
  })
})

describe('applyGrooveToVelocity', () => {
  it('modulates velocity by skeleton', () => {
    const skeleton = [1.0, 0.5, 0.8, 0.3]
    const velocities = applyGrooveToVelocity(0.8, skeleton, 1.0)
    expect(velocities[0]).toBeCloseTo(0.8)
    expect(velocities[1]).toBeCloseTo(0.4)
    expect(velocities[2]).toBeCloseTo(0.64)
    expect(velocities[3]).toBeCloseTo(0.24)
  })

  it('respects strength parameter', () => {
    const skeleton = [1.0, 0.5]
    const full = applyGrooveToVelocity(0.8, skeleton, 1.0)
    const half = applyGrooveToVelocity(0.8, skeleton, 0.5)
    // At strength 0.5, modulation is halved
    expect(half[1]).toBeGreaterThan(Number(full[1]))
  })

  it('returns base velocity at strength 0', () => {
    const skeleton = [1.0, 0.5, 0.3]
    const velocities = applyGrooveToVelocity(0.8, skeleton, 0)
    expect(velocities[0]).toBeCloseTo(0.8)
    expect(velocities[1]).toBeCloseTo(0.8)
    expect(velocities[2]).toBeCloseTo(0.8)
  })

  it('clamps to 0-1', () => {
    const skeleton = [2.0, 0.5]
    const velocities = applyGrooveToVelocity(0.8, skeleton, 1.0)
    expect(velocities[0]).toBeLessThanOrEqual(1)
  })

  it('handles empty skeleton', () => {
    const velocities = applyGrooveToVelocity(0.8, [], 1.0)
    expect(velocities).toEqual([])
  })

  it('uses default strength of 1.0', () => {
    const skeleton = [1.0, 0.5]
    const velocities = applyGrooveToVelocity(0.8, skeleton)
    expect(velocities[1]).toBeCloseTo(0.4)
  })
})

describe('blendGrooveSkeletons', () => {
  it('returns a at blend 0', () => {
    const a = [1, 0, 0.5]
    const b = [0, 1, 0.5]
    expect(blendGrooveSkeletons(a, b, 0)).toEqual(a)
  })

  it('returns b at blend 1', () => {
    const a = [1, 0, 0.5]
    const b = [0, 1, 0.5]
    expect(blendGrooveSkeletons(a, b, 1)).toEqual(b)
  })

  it('interpolates at blend 0.5', () => {
    const a = [1, 0]
    const b = [0, 1]
    const blended = blendGrooveSkeletons(a, b, 0.5)
    expect(blended[0]).toBeCloseTo(0.5)
    expect(blended[1]).toBeCloseTo(0.5)
  })

  it('handles different length arrays', () => {
    const a = [1, 0]
    const b = [0, 1, 0.5, 0.8]
    const blended = blendGrooveSkeletons(a, b, 0.5)
    expect(blended.length).toBe(4)
  })

  it('treats missing values as 0', () => {
    const a = [1]
    const b = [0, 1]
    const blended = blendGrooveSkeletons(a, b, 0.5)
    // b[1] = 1, a[1] = 0 (missing)
    expect(blended[1]).toBeCloseTo(0.5)
  })

  it('handles empty arrays', () => {
    expect(blendGrooveSkeletons([], [], 0.5)).toEqual([])
    expect(blendGrooveSkeletons([1], [], 0.5)).toEqual([0.5])
  })
})
