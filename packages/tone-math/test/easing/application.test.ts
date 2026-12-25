import { describe, expect, it } from 'vite-plus/test'
import { applyEasing, getEasingFunction } from '../../src/easing/easing.js'

describe('getEasingFunction', () => {
  it('returns linear for undefined', () => {
    const fn = getEasingFunction(undefined)
    expect(fn(0.5)).toBe(0.5)
  })

  it('returns preset for string', () => {
    const fn = getEasingFunction('cubicInOut')
    expect(fn(0)).toBe(0)
    expect(fn(1)).toBe(1)
  })

  it('returns bezier for array', () => {
    const fn = getEasingFunction([0.42, 0, 0.58, 1])
    expect(fn(0)).toBe(0)
    expect(fn(1)).toBe(1)
  })

  it('returns linear for unknown preset', () => {
    // @ts-expect-error testing invalid input
    const fn = getEasingFunction('unknownPreset')
    expect(fn(0.5)).toBe(0.5)
  })
})

describe('applyEasing', () => {
  it('applies easing to value', () => {
    expect(applyEasing(0.5, 'linear')).toBe(0.5)
    expect(applyEasing(0.5, 'quadIn')).toBeCloseTo(0.25)
  })

  it('applies bezier easing', () => {
    const result = applyEasing(0.5, [0.42, 0, 0.58, 1])
    expect(result).toBeGreaterThan(0)
    expect(result).toBeLessThan(1)
  })
})
