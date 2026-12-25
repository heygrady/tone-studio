import { describe, expect, it } from 'vite-plus/test'
import {
  clamp,
  euclideanDistance,
  featureDistance3D,
  inverseLerp,
  lerp,
  normalize,
  remap,
  smootherstep,
  smoothstep,
} from '../../src/math/math.js'

describe('clamp', () => {
  it('clamps value below min', () => {
    expect(clamp(-5, 0, 10)).toBe(0)
  })

  it('clamps value above max', () => {
    expect(clamp(15, 0, 10)).toBe(10)
  })

  it('returns value within range', () => {
    expect(clamp(5, 0, 10)).toBe(5)
  })

  it('handles equal min and max', () => {
    expect(clamp(5, 3, 3)).toBe(3)
  })

  it('handles negative ranges', () => {
    expect(clamp(-5, -10, -2)).toBe(-5)
    expect(clamp(-15, -10, -2)).toBe(-10)
    expect(clamp(0, -10, -2)).toBe(-2)
  })
})

describe('lerp', () => {
  it('returns a at t=0', () => {
    expect(lerp(0, 10, 0)).toBe(0)
  })

  it('returns b at t=1', () => {
    expect(lerp(0, 10, 1)).toBe(10)
  })

  it('returns midpoint at t=0.5', () => {
    expect(lerp(0, 10, 0.5)).toBe(5)
  })

  it('handles negative values', () => {
    expect(lerp(-10, 10, 0.5)).toBe(0)
  })

  it('handles t > 1', () => {
    expect(lerp(0, 10, 2)).toBe(20)
  })

  it('handles t < 0', () => {
    expect(lerp(0, 10, -1)).toBe(-10)
  })
})

describe('inverseLerp', () => {
  it('returns 0 when value equals a', () => {
    expect(inverseLerp(0, 10, 0)).toBe(0)
  })

  it('returns 1 when value equals b', () => {
    expect(inverseLerp(0, 10, 10)).toBe(1)
  })

  it('returns 0.5 for midpoint', () => {
    expect(inverseLerp(0, 10, 5)).toBe(0.5)
  })

  it('returns 0 when a equals b', () => {
    expect(inverseLerp(5, 5, 5)).toBe(0)
  })

  it('handles values outside range', () => {
    expect(inverseLerp(0, 10, 15)).toBe(1.5)
    expect(inverseLerp(0, 10, -5)).toBe(-0.5)
  })
})

describe('remap', () => {
  it('remaps value from one range to another', () => {
    expect(remap(5, 0, 10, 0, 100)).toBe(50)
  })

  it('handles different output ranges', () => {
    expect(remap(0, 0, 10, 100, 200)).toBe(100)
    expect(remap(10, 0, 10, 100, 200)).toBe(200)
  })

  it('handles inverted output range', () => {
    expect(remap(0, 0, 10, 100, 0)).toBe(100)
    expect(remap(10, 0, 10, 100, 0)).toBe(0)
  })

  it('handles values outside input range', () => {
    expect(remap(15, 0, 10, 0, 100)).toBe(150)
  })
})

describe('euclideanDistance', () => {
  it('returns 0 for identical vectors', () => {
    expect(euclideanDistance([1, 2, 3], [1, 2, 3])).toBe(0)
  })

  it('calculates 1D distance', () => {
    expect(euclideanDistance([0], [5])).toBe(5)
  })

  it('calculates 2D distance', () => {
    expect(euclideanDistance([0, 0], [3, 4])).toBe(5)
  })

  it('calculates 3D distance', () => {
    expect(euclideanDistance([0, 0, 0], [1, 2, 2])).toBe(3)
  })

  it('throws on length mismatch', () => {
    expect(() => euclideanDistance([1, 2], [1, 2, 3])).toThrow('same length')
  })

  it('handles empty vectors', () => {
    expect(euclideanDistance([], [])).toBe(0)
  })
})

describe('featureDistance3D', () => {
  it('returns 0 for identical features', () => {
    const a = { x: 0.5, y: 0.5, z: 0.5 }
    expect(featureDistance3D(a, a)).toBe(0)
  })

  it('calculates 3D distance', () => {
    const a = { x: 0, y: 0, z: 0 }
    const b = { x: 1, y: 0, z: 0 }
    expect(featureDistance3D(a, b)).toBe(1)
  })

  it('calculates diagonal distance', () => {
    const a = { x: 0, y: 0, z: 0 }
    const b = { x: 1, y: 2, z: 2 }
    expect(featureDistance3D(a, b)).toBe(3)
  })
})

describe('normalize', () => {
  it('normalizes to 0-1', () => {
    expect(normalize(50, 0, 100)).toBe(0.5)
    expect(normalize(0, 0, 100)).toBe(0)
    expect(normalize(100, 0, 100)).toBe(1)
  })

  it('clamps to 0-1', () => {
    expect(normalize(-10, 0, 100)).toBe(0)
    expect(normalize(110, 0, 100)).toBe(1)
  })

  it('handles custom ranges', () => {
    expect(normalize(75, 50, 100)).toBe(0.5)
  })
})

describe('smoothstep', () => {
  it('returns 0 at t=0', () => {
    expect(smoothstep(0)).toBe(0)
  })

  it('returns 1 at t=1', () => {
    expect(smoothstep(1)).toBe(1)
  })

  it('returns 0.5 at t=0.5', () => {
    expect(smoothstep(0.5)).toBeCloseTo(0.5)
  })

  it('is slower at edges', () => {
    expect(smoothstep(0.1)).toBeLessThan(0.1)
    expect(smoothstep(0.9)).toBeGreaterThan(0.9)
  })
})

describe('smootherstep', () => {
  it('returns 0 at t=0', () => {
    expect(smootherstep(0)).toBe(0)
  })

  it('returns 1 at t=1', () => {
    expect(smootherstep(1)).toBe(1)
  })

  it('returns 0.5 at t=0.5', () => {
    expect(smootherstep(0.5)).toBeCloseTo(0.5)
  })

  it('is even smoother than smoothstep', () => {
    // smootherstep should be slower at edges than smoothstep
    expect(smootherstep(0.1)).toBeLessThan(smoothstep(0.1))
    expect(smootherstep(0.9)).toBeGreaterThan(smoothstep(0.9))
  })
})
