import { describe, expect, it } from 'vite-plus/test'
import { featureDistance } from '../../../src/tiv'

describe('progression/phrases/utils', () => {
  describe('featureDistance', () => {
    it('returns 0 for identical features', () => {
      const features = { tension: 0.5, brightness: 0.5, complexity: 0.5 }
      expect(featureDistance(features, features)).toBe(0)
    })

    it('calculates Euclidean distance', () => {
      const a = { tension: 0, brightness: 0, complexity: 0 }
      const b = { tension: 1, brightness: 0, complexity: 0 }

      // sqrt(1^2 + 0^2 + 0^2) = 1
      expect(featureDistance(a, b)).toBe(1)
    })

    it('handles 3D distance correctly', () => {
      const a = { tension: 0, brightness: 0, complexity: 0 }
      const b = { tension: 1, brightness: 1, complexity: 1 }

      // sqrt(1^2 + 1^2 + 1^2) = sqrt(3) ≈ 1.732
      expect(featureDistance(a, b)).toBeCloseTo(Math.sqrt(3), 5)
    })
  })
})
