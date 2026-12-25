import { describe, expect, it } from 'vite-plus/test'
import { BEZIER_PRESETS, createBezierEasing } from '../../src/easing/bezier.js'

describe('createBezierEasing', () => {
  it('creates linear curve for [0,0,1,1]', () => {
    const ease = createBezierEasing([0, 0, 1, 1])
    expect(ease(0)).toBe(0)
    expect(ease(0.5)).toBeCloseTo(0.5, 1)
    expect(ease(1)).toBe(1)
  })

  it('creates ease-in-out curve', () => {
    const ease = createBezierEasing(BEZIER_PRESETS.easeInOut)
    expect(ease(0)).toBe(0)
    expect(ease(1)).toBe(1)
    // ease-in-out is slower at ends
    expect(ease(0.25)).toBeLessThan(0.25)
    expect(ease(0.75)).toBeGreaterThan(0.75)
  })

  it('handles edge values', () => {
    const ease = createBezierEasing([0.42, 0, 0.58, 1])
    expect(ease(0)).toBe(0)
    expect(ease(1)).toBe(1)
    expect(ease(-0.1)).toBe(0)
    expect(ease(1.1)).toBe(1)
  })
})

describe('BEZIER_PRESETS', () => {
  it('contains CSS preset curves', () => {
    expect(BEZIER_PRESETS.ease).toEqual([0.25, 0.1, 0.25, 1.0])
    expect(BEZIER_PRESETS.easeIn).toEqual([0.42, 0, 1.0, 1.0])
    expect(BEZIER_PRESETS.easeOut).toEqual([0, 0, 0.58, 1.0])
    expect(BEZIER_PRESETS.easeInOut).toEqual([0.42, 0, 0.58, 1.0])
  })
})
