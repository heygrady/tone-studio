import { describe, expect, test } from 'vite-plus/test'

import {
  type MidiVelocity,
  velocityCurveCustom,
  velocityCurveExponential,
  velocityCurveLinear,
  velocityCurveLogarithmic,
  velocityTransform,
} from '../../src/index.js'

describe('velocityCurves', () => {
  describe('velocityCurveLinear', () => {
    test('returns identity', () => {
      expect(velocityCurveLinear(0 as MidiVelocity)).toBe(0)
      expect(velocityCurveLinear(64 as MidiVelocity)).toBe(64)
      expect(velocityCurveLinear(100 as MidiVelocity)).toBe(100)
      expect(velocityCurveLinear(127 as MidiVelocity)).toBe(127)
    })
  })

  describe('velocityCurveExponential', () => {
    test('makes soft notes softer', () => {
      const result = velocityCurveExponential(32 as MidiVelocity)
      expect(result).toBeLessThan(32)
      expect(result).toBeGreaterThanOrEqual(0)
    })

    test('increases dynamic contrast', () => {
      // With exponent > 1, the curve makes values below 127 smaller
      // (100/127)^2 * 127 ≈ 79
      const result = velocityCurveExponential(100 as MidiVelocity)
      expect(result).toBeLessThan(100)
      expect(result).toBeGreaterThanOrEqual(0)
      expect(result).toBeLessThanOrEqual(127)
    })

    test('preserves extremes', () => {
      expect(velocityCurveExponential(0 as MidiVelocity)).toBe(0)
      expect(velocityCurveExponential(127 as MidiVelocity)).toBe(127)
    })

    test('respects custom exponent', () => {
      const vel = 64 as MidiVelocity
      const curve1 = velocityCurveExponential(vel, 1.5)
      const curve2 = velocityCurveExponential(vel, 2.5)

      // Higher exponent = more curve (softer)
      expect(curve2).toBeLessThan(curve1)
    })

    test('exponent = 1 is linear', () => {
      for (let vel = 0; vel <= 127; vel++) {
        const result = velocityCurveExponential(vel as MidiVelocity, 1.0)
        expect(result).toBe(vel)
      }
    })
  })

  describe('velocityCurveLogarithmic', () => {
    test('compresses dynamic range', () => {
      const soft = velocityCurveLogarithmic(32 as MidiVelocity)

      // Soft should be louder (compression lifts soft notes)
      expect(soft).toBeGreaterThan(32)

      // The curve compresses the overall range
      // (soft notes get louder, extreme dynamics are reduced)
      expect(soft).toBeLessThanOrEqual(127)
    })

    test('preserves extremes', () => {
      expect(velocityCurveLogarithmic(0 as MidiVelocity)).toBe(0)
      expect(velocityCurveLogarithmic(127 as MidiVelocity)).toBe(127)
    })

    test('respects strength parameter', () => {
      const vel = 64 as MidiVelocity
      const weak = velocityCurveLogarithmic(vel, 0.1)
      const strong = velocityCurveLogarithmic(vel, 1.0)

      // Different strengths = different results
      expect(weak).not.toBe(strong)
    })

    test('always returns valid range', () => {
      for (let vel = 0; vel <= 127; vel++) {
        const result = velocityCurveLogarithmic(vel as MidiVelocity)
        expect(result).toBeGreaterThanOrEqual(0)
        expect(result).toBeLessThanOrEqual(127)
      }
    })
  })

  describe('velocityCurveCustom', () => {
    test('uses lookup table', () => {
      // Create inverse curve
      const inverseCurve = Array.from({ length: 128 }, (_, i) => 127 - i)

      expect(velocityCurveCustom(0 as MidiVelocity, inverseCurve)).toBe(127)
      expect(velocityCurveCustom(100 as MidiVelocity, inverseCurve)).toBe(27)
      expect(velocityCurveCustom(127 as MidiVelocity, inverseCurve)).toBe(0)
    })

    test('throws on invalid curve length', () => {
      const shortCurve = Array.from({ length: 64 }, (_, i) => i)
      expect(() => velocityCurveCustom(64 as MidiVelocity, shortCurve)).toThrow(
        'must have 128 values'
      )
    })

    test('clamps out-of-range values', () => {
      const curve = Array.from({ length: 128 }, () => 200)
      const result = velocityCurveCustom(64 as MidiVelocity, curve)
      expect(result).toBe(127)
    })

    test('rounds fractional values', () => {
      const curve = Array.from({ length: 128 }, (_, i) => i + 0.7)
      const result = velocityCurveCustom(10 as MidiVelocity, curve)
      expect(result).toBe(11) // 10.7 rounded
    })
  })

  describe('velocityTransform', () => {
    test('applies offset', () => {
      expect(velocityTransform(64 as MidiVelocity, 10)).toBe(74)
      expect(velocityTransform(64 as MidiVelocity, -10)).toBe(54)
    })

    test('applies scale', () => {
      expect(velocityTransform(64 as MidiVelocity, 0, 0.5)).toBe(32)
      expect(velocityTransform(64 as MidiVelocity, 0, 1.5)).toBe(96)
    })

    test('combines offset and scale', () => {
      // (64 - 10) * 1.5 = 81
      expect(velocityTransform(64 as MidiVelocity, -10, 1.5)).toBe(81)
    })

    test('clamps to valid range', () => {
      expect(velocityTransform(100 as MidiVelocity, 50)).toBe(127)
      expect(velocityTransform(10 as MidiVelocity, -20)).toBe(0)
      expect(velocityTransform(64 as MidiVelocity, 0, 5)).toBe(127)
    })

    test('default parameters', () => {
      // offset = 0, scale = 1.0
      expect(velocityTransform(64 as MidiVelocity)).toBe(64)
    })
  })
})
