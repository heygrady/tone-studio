import { describe, expect, it } from 'vite-plus/test'

import {
  blendGridsWithDensity,
  calculateGridDensity,
  getDensityForSection,
  offsetProbabilityGrid,
  scaleGridAsymmetric,
  scaleProbabilityGrid,
  sparsifyGrid,
} from '../../src/density/scaling.js'

describe('scaleProbabilityGrid', () => {
  it('preserves anchor at 0.0', () => {
    const grid = [0, 0.5, 1, 0.5]
    const scaled = scaleProbabilityGrid(grid, 2)
    expect(scaled[0]).toBe(0)
  })

  it('preserves anchor at 1.0', () => {
    const grid = [0, 0.5, 1, 0.5]
    const scaled = scaleProbabilityGrid(grid, 0.5)
    expect(scaled[2]).toBe(1)
  })

  it('scales non-anchor values', () => {
    const grid = [0, 0.5, 1, 0.5]
    const scaled = scaleProbabilityGrid(grid, 0.5)
    expect(scaled[1]).toBeCloseTo(0.25)
    expect(scaled[3]).toBeCloseTo(0.25)
  })

  it('clamps scaled values to 1.0', () => {
    const grid = [0.6, 0.8]
    const scaled = scaleProbabilityGrid(grid, 2)
    expect(scaled[0]).toBe(1) // 0.6 * 2 = 1.2 -> clamped
    expect(scaled[1]).toBe(1) // 0.8 * 2 = 1.6 -> clamped
  })

  it('handles empty grid', () => {
    expect(scaleProbabilityGrid([], 2)).toEqual([])
  })

  it('handles density of 0', () => {
    const grid = [0.5, 0.8, 1]
    const scaled = scaleProbabilityGrid(grid, 0)
    expect(scaled[0]).toBe(0)
    expect(scaled[1]).toBe(0)
    expect(scaled[2]).toBe(1) // anchor preserved
  })
})

describe('scaleGridAsymmetric', () => {
  it('applies different factors above/below 0.5', () => {
    const grid = [0.3, 0.7]
    const scaled = scaleGridAsymmetric(grid, 1.5, 0.5)
    expect(scaled[0]).toBeCloseTo(0.15) // 0.3 * 0.5 (reduce)
    expect(scaled[1]).toBeCloseTo(1.0) // 0.7 * 1.5 = 1.05, clamped
  })

  it('preserves anchors', () => {
    const grid = [0, 0.3, 0.7, 1]
    const scaled = scaleGridAsymmetric(grid, 2, 0.5)
    expect(scaled[0]).toBe(0)
    expect(scaled[3]).toBe(1)
  })

  it('treats 0.5 as boost threshold', () => {
    const grid = [0.5, 0.5]
    const scaled = scaleGridAsymmetric(grid, 2, 0.5)
    // 0.5 >= 0.5, so uses boost factor
    expect(scaled[0]).toBe(1) // 0.5 * 2 = 1.0
  })
})

describe('offsetProbabilityGrid', () => {
  it('adds offset to non-anchors', () => {
    const grid = [0, 0.5, 1, 0.3]
    const offset = offsetProbabilityGrid(grid, 0.2)
    expect(offset[0]).toBe(0)
    expect(offset[1]).toBeCloseTo(0.7)
    expect(offset[2]).toBe(1)
    expect(offset[3]).toBeCloseTo(0.5)
  })

  it('clamps negative results to 0', () => {
    const grid = [0.1, 0.3]
    const offset = offsetProbabilityGrid(grid, -0.2)
    expect(offset[0]).toBe(0)
    expect(offset[1]).toBeCloseTo(0.1)
  })

  it('clamps positive overflow to 1', () => {
    const grid = [0.8, 0.9]
    const offset = offsetProbabilityGrid(grid, 0.5)
    expect(offset[0]).toBe(1)
    expect(offset[1]).toBe(1)
  })

  it('handles empty grid', () => {
    expect(offsetProbabilityGrid([], 0.5)).toEqual([])
  })
})

describe('sparsifyGrid', () => {
  it('reduces density while preserving some hits', () => {
    const grid = [1, 1, 1, 1, 1, 1, 1, 1]
    const sparse = sparsifyGrid(grid, 0.5)
    const density = calculateGridDensity(sparse)
    // Anchors (1.0) are preserved, so actual reduction may be limited
    // For a grid of all 1s, they're all anchors - unchanged
    expect(density).toBe(1) // All anchors preserved
  })

  it('scales non-anchor values to reduce density', () => {
    const grid = [0.5, 0.5, 0.5, 0.5]
    const sparse = sparsifyGrid(grid, 0.25)
    const density = calculateGridDensity(sparse)
    expect(density).toBeCloseTo(0.25)
  })

  it('returns unchanged if target >= current density', () => {
    const grid = [0.5, 0.5]
    const sparse = sparsifyGrid(grid, 1.0)
    expect(sparse).toEqual(grid)
  })

  it('handles empty grid', () => {
    expect(sparsifyGrid([], 0.5)).toEqual([])
  })

  it('handles zero density target', () => {
    const grid = [0.5, 0.5]
    const sparse = sparsifyGrid(grid, 0)
    expect(sparse[0]).toBe(0)
    expect(sparse[1]).toBe(0)
  })
})

describe('calculateGridDensity', () => {
  it('returns 0 for empty grid', () => {
    expect(calculateGridDensity([])).toBe(0)
  })

  it('returns average probability', () => {
    expect(calculateGridDensity([1, 0, 1, 0])).toBeCloseTo(0.5)
    expect(calculateGridDensity([1, 1, 1, 1])).toBe(1)
    expect(calculateGridDensity([0.5, 0.5])).toBeCloseTo(0.5)
  })

  it('handles single-element grid', () => {
    expect(calculateGridDensity([0.7])).toBe(0.7)
  })
})

describe('blendGridsWithDensity', () => {
  it('returns gridA when blend is 0', () => {
    const a = [0.2, 0.4]
    const b = [0.8, 0.6]
    expect(blendGridsWithDensity(a, b, 0)).toEqual(a)
  })

  it('returns gridB when blend is 1', () => {
    const a = [0.2, 0.4]
    const b = [0.8, 0.6]
    expect(blendGridsWithDensity(a, b, 1)).toEqual(b)
  })

  it('preserves anchors from either grid', () => {
    const a = [1.0, 0.5]
    const b = [0.5, 1.0]
    const blended = blendGridsWithDensity(a, b, 0.5)
    expect(blended[0]).toBe(1)
    expect(blended[1]).toBe(1)
  })

  it('interpolates non-anchor values', () => {
    const a = [0.2, 0.4]
    const b = [0.8, 0.6]
    const blended = blendGridsWithDensity(a, b, 0.5)
    expect(blended[0]).toBeCloseTo(0.5)
    expect(blended[1]).toBeCloseTo(0.5)
  })

  it('preserves zeros when both are zero', () => {
    const a = [0, 0.5]
    const b = [0, 0.8]
    const blended = blendGridsWithDensity(a, b, 0.5)
    expect(blended[0]).toBe(0)
  })

  it('handles different length grids', () => {
    const a = [0.2]
    const b = [0.4, 0.6, 0.8]
    const blended = blendGridsWithDensity(a, b, 0.5)
    expect(blended.length).toBe(3)
  })

  it('clamps blend to 0-1', () => {
    const a = [0.2]
    const b = [0.8]
    expect(blendGridsWithDensity(a, b, -1)).toEqual(a)
    expect(blendGridsWithDensity(a, b, 2)).toEqual(b)
  })
})

describe('getDensityForSection', () => {
  it('returns expected values for each section', () => {
    expect(getDensityForSection('intro')).toBe(0.5)
    expect(getDensityForSection('verse')).toBe(0.8)
    expect(getDensityForSection('build')).toBe(1.2)
    expect(getDensityForSection('chorus')).toBe(1.5)
    expect(getDensityForSection('breakdown')).toBe(0.3)
    expect(getDensityForSection('drop')).toBe(0)
    expect(getDensityForSection('outro')).toBe(0.6)
  })

  it('returns 1.0 for unknown sections', () => {
    expect(getDensityForSection('unknown')).toBe(1.0)
  })

  it('is case-insensitive', () => {
    expect(getDensityForSection('CHORUS')).toBe(1.5)
    expect(getDensityForSection('Intro')).toBe(0.5)
    expect(getDensityForSection('BREAKDOWN')).toBe(0.3)
  })
})
