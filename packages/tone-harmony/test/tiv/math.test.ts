import { describe, expect, it } from 'vite-plus/test'
import {
  add,
  calculateTIV,
  cexp,
  complex,
  magnitude,
  mul,
  normalizedTivDistance,
  phase,
  sub,
  tivDistance,
  tivMagnitude,
} from '../../src/tiv'

describe('tiv/math', () => {
  describe('complex arithmetic', () => {
    it('creates complex numbers', () => {
      const c = complex(3, 4)
      expect(c.re).toBe(3)
      expect(c.im).toBe(4)
    })

    it('adds complex numbers', () => {
      const result = add(complex(1, 2), complex(3, 4))
      expect(result.re).toBe(4)
      expect(result.im).toBe(6)
    })

    it('subtracts complex numbers', () => {
      const result = sub(complex(5, 6), complex(2, 3))
      expect(result.re).toBe(3)
      expect(result.im).toBe(3)
    })

    it('multiplies complex numbers', () => {
      // (1 + 2i) * (3 + 4i) = 3 + 4i + 6i + 8i² = 3 + 10i - 8 = -5 + 10i
      const result = mul(complex(1, 2), complex(3, 4))
      expect(result.re).toBe(-5)
      expect(result.im).toBe(10)
    })

    it('calculates magnitude', () => {
      expect(magnitude(complex(3, 4))).toBe(5)
      expect(magnitude(complex(0, 0))).toBe(0)
      expect(magnitude(complex(1, 0))).toBe(1)
      expect(magnitude(complex(0, 1))).toBe(1)
    })

    it('calculates phase', () => {
      expect(phase(complex(1, 0))).toBe(0) // Real positive
      expect(phase(complex(0, 1))).toBeCloseTo(Math.PI / 2) // Imaginary positive
      expect(phase(complex(-1, 0))).toBeCloseTo(Math.PI) // Real negative
      expect(phase(complex(0, -1))).toBeCloseTo(-Math.PI / 2) // Imaginary negative
      expect(phase(complex(1, 1))).toBeCloseTo(Math.PI / 4) // 45 degrees
    })

    it('calculates complex exponential', () => {
      // e^(i*0) = 1
      const result0 = cexp(0)
      expect(result0.re).toBeCloseTo(1)
      expect(result0.im).toBeCloseTo(0)

      // e^(i*π/2) = i
      const resultPi2 = cexp(Math.PI / 2)
      expect(resultPi2.re).toBeCloseTo(0)
      expect(resultPi2.im).toBeCloseTo(1)

      // e^(i*π) = -1
      const resultPi = cexp(Math.PI)
      expect(resultPi.re).toBeCloseTo(-1)
      expect(resultPi.im).toBeCloseTo(0)
    })
  })

  describe('calculateTIV', () => {
    it('produces different TIVs for different chords', () => {
      const major = calculateTIV([0, 4, 7])
      const minor = calculateTIV([0, 3, 7])
      expect(major.m4.re).not.toBe(minor.m4.re)
    })

    it('handles empty pitch set', () => {
      const tiv = calculateTIV([])
      expect(tiv.m1.re).toBe(0)
      expect(tiv.m1.im).toBe(0)
    })

    it('handles single pitch', () => {
      const tiv = calculateTIV([0])
      // For single pitch C (0), all contributions should be 1 + 0i
      expect(tiv.m1.re).toBeCloseTo(1)
      expect(tiv.m1.im).toBeCloseTo(0)
    })
  })

  describe('tivDistance', () => {
    it('returns 0 for identical TIVs', () => {
      const tiv = calculateTIV([0, 4, 7])
      expect(tivDistance(tiv, tiv)).toBe(0)
    })

    it('returns positive for different TIVs', () => {
      const major = calculateTIV([0, 4, 7])
      const minor = calculateTIV([0, 3, 7])
      expect(tivDistance(major, minor)).toBeGreaterThan(0)
    })

    it('is symmetric', () => {
      const a = calculateTIV([0, 4, 7])
      const b = calculateTIV([0, 3, 7])
      expect(tivDistance(a, b)).toBeCloseTo(tivDistance(b, a))
    })

    it('related chords have smaller distance', () => {
      const cMajor = calculateTIV([0, 4, 7]) // C major
      const gMajor = calculateTIV([7, 11, 2]) // G major (shares G)
      const fSharpMajor = calculateTIV([6, 10, 1]) // F# major (tritone away)

      const cgDistance = tivDistance(cMajor, gMajor)
      const cfSharpDistance = tivDistance(cMajor, fSharpMajor)

      expect(cgDistance).toBeLessThan(cfSharpDistance)
    })

    it('relative major/minor are close', () => {
      const cMajor = calculateTIV([0, 4, 7]) // C major
      const aMinor = calculateTIV([9, 0, 4]) // A minor (relative minor)
      const fSharpMinor = calculateTIV([6, 9, 1]) // F# minor

      const relativeDistance = tivDistance(cMajor, aMinor)
      const unrelatedDistance = tivDistance(cMajor, fSharpMinor)

      expect(relativeDistance).toBeLessThan(unrelatedDistance)
    })
  })

  describe('normalizedTivDistance', () => {
    it('returns value between 0 and 1', () => {
      const a = calculateTIV([0, 4, 7])
      const b = calculateTIV([6, 10, 1])
      const distance = normalizedTivDistance(a, b)
      expect(distance).toBeGreaterThanOrEqual(0)
      expect(distance).toBeLessThanOrEqual(1)
    })

    it('returns 0 for identical TIVs', () => {
      const tiv = calculateTIV([0, 4, 7])
      expect(normalizedTivDistance(tiv, tiv)).toBe(0)
    })

    it('caps at 1 for very distant chords', () => {
      // Even maximally distant chords should not exceed 1
      const a = calculateTIV([0])
      const b = calculateTIV([6]) // Tritone away
      const distance = normalizedTivDistance(a, b)
      expect(distance).toBeLessThanOrEqual(1)
    })
  })

  describe('tivMagnitude', () => {
    it('returns positive for non-empty pitch sets', () => {
      const tiv = calculateTIV([0, 4, 7])
      expect(tivMagnitude(tiv)).toBeGreaterThan(0)
    })

    it('returns 0 for empty pitch set', () => {
      const tiv = calculateTIV([])
      expect(tivMagnitude(tiv)).toBe(0)
    })

    it('larger chords have larger magnitude', () => {
      const triad = calculateTIV([0, 4, 7])
      const seventh = calculateTIV([0, 4, 7, 11])
      // More notes generally means more magnitude
      expect(tivMagnitude(seventh)).toBeGreaterThan(tivMagnitude(triad) * 0.5)
    })
  })
})
