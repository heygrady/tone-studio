import { describe, expect, it } from 'vite-plus/test'
import {
  getSynthwaveVelocityCurve,
  getVelocityFromCurve,
  VELOCITY_CURVE_FLAT,
  VELOCITY_CURVE_SWMW,
} from '../../src/velocity/curves.js'

describe('VELOCITY_CURVE_SWMW', () => {
  it('has 16 values', () => {
    expect(VELOCITY_CURVE_SWMW).toHaveLength(16)
  })

  it('has strongest value at position 0', () => {
    expect(VELOCITY_CURVE_SWMW[0]).toBe(1.0)
  })

  it('follows SWMW pattern per beat', () => {
    // Each beat: Strong, Weak, Medium, Weak
    // Beat 1: 1.0, 0.5, 0.75, 0.5
    expect(VELOCITY_CURVE_SWMW[0]).toBe(1.0) // Strong
    expect(VELOCITY_CURVE_SWMW[1]).toBe(0.5) // Weak
    expect(VELOCITY_CURVE_SWMW[2]).toBe(0.75) // Medium
    expect(VELOCITY_CURVE_SWMW[3]).toBe(0.5) // Weak
  })

  it('has decreasing strong beats across bar', () => {
    expect(VELOCITY_CURVE_SWMW[0]).toBeGreaterThan(
      Number(VELOCITY_CURVE_SWMW[4])
    )
    expect(VELOCITY_CURVE_SWMW[8]).toBeGreaterThan(
      Number(VELOCITY_CURVE_SWMW[12])
    )
  })

  it('has all values in valid range 0-1', () => {
    for (const value of VELOCITY_CURVE_SWMW) {
      expect(value).toBeGreaterThanOrEqual(0)
      expect(value).toBeLessThanOrEqual(1)
    }
  })
})

describe('VELOCITY_CURVE_FLAT', () => {
  it('has 16 values', () => {
    expect(VELOCITY_CURVE_FLAT).toHaveLength(16)
  })

  it('has uniform values', () => {
    const allSame = VELOCITY_CURVE_FLAT.every((v) => v === 0.8)
    expect(allSame).toBe(true)
  })
})

describe('getSynthwaveVelocityCurve', () => {
  it('returns correct value for each position', () => {
    expect(getSynthwaveVelocityCurve(0)).toBe(1.0)
    expect(getSynthwaveVelocityCurve(4)).toBe(0.9)
  })

  it('wraps for positions > 15', () => {
    expect(getSynthwaveVelocityCurve(16)).toBe(getSynthwaveVelocityCurve(0))
    expect(getSynthwaveVelocityCurve(20)).toBe(getSynthwaveVelocityCurve(4))
  })

  it('handles negative positions by wrapping', () => {
    // -1 should wrap to position 15
    expect(getSynthwaveVelocityCurve(-1)).toBe(VELOCITY_CURVE_SWMW[15])
    // -16 should wrap to position 0
    expect(getSynthwaveVelocityCurve(-16)).toBe(VELOCITY_CURVE_SWMW[0])
  })
})

describe('getVelocityFromCurve', () => {
  it('returns value from curve at position', () => {
    const curve = [0.1, 0.2, 0.3, 0.4]
    expect(getVelocityFromCurve(curve, 0)).toBe(0.1)
    expect(getVelocityFromCurve(curve, 2)).toBe(0.3)
  })

  it('wraps for positions beyond curve length', () => {
    const curve = [0.1, 0.2]
    expect(getVelocityFromCurve(curve, 4)).toBe(0.1)
    expect(getVelocityFromCurve(curve, 5)).toBe(0.2)
  })

  it('handles negative positions by wrapping', () => {
    const curve = [0.1, 0.2, 0.3, 0.4]
    expect(getVelocityFromCurve(curve, -1)).toBe(0.4)
    expect(getVelocityFromCurve(curve, -4)).toBe(0.1)
  })

  it('returns default for empty curve', () => {
    const curve: number[] = []
    expect(getVelocityFromCurve(curve, 0)).toBe(0.8)
  })

  it('works with SWMW curve', () => {
    expect(getVelocityFromCurve(VELOCITY_CURVE_SWMW, 0)).toBe(1.0)
    expect(getVelocityFromCurve(VELOCITY_CURVE_SWMW, 1)).toBe(0.5)
  })
})
