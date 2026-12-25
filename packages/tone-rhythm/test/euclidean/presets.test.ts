import { describe, expect, it } from 'vite-plus/test'

import {
  EUCLIDEAN_PRESETS,
  EUCLIDEAN_RHYTHMS,
  getEuclideanPreset,
} from '../../src/euclidean/presets.js'

describe('EUCLIDEAN_RHYTHMS', () => {
  it('has correct hit count for tresillo', () => {
    const hits = EUCLIDEAN_RHYTHMS.tresillo.filter(Boolean).length
    expect(hits).toBe(3)
  })

  it('has correct hit count for cinquillo', () => {
    const hits = EUCLIDEAN_RHYTHMS.cinquillo.filter(Boolean).length
    expect(hits).toBe(5)
  })

  it('has correct length for tresillo (8 steps)', () => {
    expect(EUCLIDEAN_RHYTHMS.tresillo).toHaveLength(8)
  })

  it('has correct length for bossaNova (16 steps)', () => {
    expect(EUCLIDEAN_RHYTHMS.bossaNova).toHaveLength(16)
  })

  it('has correct hit count for waltz', () => {
    const hits = EUCLIDEAN_RHYTHMS.waltz.filter(Boolean).length
    expect(hits).toBe(3)
    expect(EUCLIDEAN_RHYTHMS.waltz).toHaveLength(4)
  })

  it('has correct hit count for westAfrican', () => {
    const hits = EUCLIDEAN_RHYTHMS.westAfrican.filter(Boolean).length
    expect(hits).toBe(5)
    expect(EUCLIDEAN_RHYTHMS.westAfrican).toHaveLength(12)
  })

  it('has correct hit count for dense16', () => {
    const hits = EUCLIDEAN_RHYTHMS.dense16.filter(Boolean).length
    expect(hits).toBe(9)
    expect(EUCLIDEAN_RHYTHMS.dense16).toHaveLength(16)
  })
})

describe('EUCLIDEAN_PRESETS', () => {
  it('has tresillo preset', () => {
    expect(EUCLIDEAN_PRESETS.tresillo).toEqual({ k: 3, n: 8, rotation: 0 })
  })

  it('has cinquillo preset', () => {
    expect(EUCLIDEAN_PRESETS.cinquillo).toEqual({ k: 5, n: 8, rotation: 2 })
  })

  it('has fourOnFloor preset', () => {
    expect(EUCLIDEAN_PRESETS.fourOnFloor).toEqual({ k: 4, n: 16, rotation: 0 })
  })

  it('has offbeatTresillo with rotation', () => {
    expect(EUCLIDEAN_PRESETS.offbeatTresillo).toEqual({
      k: 3,
      n: 8,
      rotation: 1,
    })
  })

  it('has halfTime preset', () => {
    expect(EUCLIDEAN_PRESETS.halfTime).toEqual({ k: 2, n: 16, rotation: 0 })
  })

  it('all presets have valid k and n values', () => {
    for (const [name, preset] of Object.entries(EUCLIDEAN_PRESETS)) {
      expect(preset.k, `${name}.k`).toBeGreaterThan(0)
      expect(preset.n, `${name}.n`).toBeGreaterThan(0)
      expect(preset.k, `${name}.k <= n`).toBeLessThanOrEqual(preset.n)
    }
  })
})

describe('getEuclideanPreset', () => {
  it('returns RhythmStep array for valid preset', () => {
    const steps = getEuclideanPreset('tresillo')
    expect(steps).toHaveLength(3)
    expect(steps[0]?.step).toBe(0)
  })

  it('returns correct number of steps for each preset', () => {
    expect(getEuclideanPreset('tresillo')).toHaveLength(3)
    expect(getEuclideanPreset('cinquillo')).toHaveLength(5)
    expect(getEuclideanPreset('fourOnFloor')).toHaveLength(4)
    expect(getEuclideanPreset('dense')).toHaveLength(9)
  })

  it('returns empty array for invalid preset', () => {
    // oxlint-disable-next-line typescript/no-explicit-any -- testing invalid input
    const steps = getEuclideanPreset('invalid' as any)
    expect(steps).toEqual([])
  })

  it('returns steps with isStrong property', () => {
    const steps = getEuclideanPreset('fourOnFloor')
    // fourOnFloor E(4,16) hits 0, 4, 8, 12 - all strong beats
    for (const step of steps) {
      expect(step.isStrong).toBeDefined()
    }
  })

  it('returns steps with duration property', () => {
    const steps = getEuclideanPreset('tresillo')
    for (const step of steps) {
      expect(step.duration).toBe(1)
    }
  })

  it('returns different steps for offbeat variant', () => {
    const normal = getEuclideanPreset('tresillo')
    const offbeat = getEuclideanPreset('offbeatTresillo')

    // Both should have same number of steps
    expect(offbeat).toHaveLength(normal.length)

    // But different positions (due to rotation)
    expect(offbeat[0]?.step).not.toBe(normal[0]?.step)
  })
})
