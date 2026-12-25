import { describe, expect, it } from 'vite-plus/test'

import {
  featureDistance,
  type PatternFeatures,
} from '../../src/patterns/types.js'

describe('featureDistance', () => {
  it('returns 0 for identical features', () => {
    const a: PatternFeatures = {
      density: 0.5,
      variation: 0.5,
      syncopation: 0.5,
    }
    const b: PatternFeatures = {
      density: 0.5,
      variation: 0.5,
      syncopation: 0.5,
    }
    expect(featureDistance(a, b)).toBe(0)
  })

  it('calculates Euclidean distance in single dimension', () => {
    const a: PatternFeatures = { density: 0, variation: 0, syncopation: 0 }
    const b: PatternFeatures = { density: 1, variation: 0, syncopation: 0 }
    expect(featureDistance(a, b)).toBe(1)
  })

  it('handles 3D distance correctly', () => {
    const a: PatternFeatures = { density: 0, variation: 0, syncopation: 0 }
    const b: PatternFeatures = { density: 1, variation: 1, syncopation: 1 }
    expect(featureDistance(a, b)).toBeCloseTo(Math.sqrt(3))
  })

  it('is symmetric', () => {
    const a: PatternFeatures = {
      density: 0.2,
      variation: 0.5,
      syncopation: 0.8,
    }
    const b: PatternFeatures = {
      density: 0.7,
      variation: 0.3,
      syncopation: 0.1,
    }
    expect(featureDistance(a, b)).toBeCloseTo(featureDistance(b, a))
  })

  it('calculates expected distance for known values', () => {
    const a: PatternFeatures = { density: 0, variation: 0, syncopation: 0 }
    const b: PatternFeatures = { density: 0.3, variation: 0.4, syncopation: 0 }
    // sqrt(0.3^2 + 0.4^2) = sqrt(0.09 + 0.16) = sqrt(0.25) = 0.5
    expect(featureDistance(a, b)).toBeCloseTo(0.5)
  })
})
