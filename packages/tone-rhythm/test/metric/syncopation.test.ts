import { Rng } from '@heygrady/tone-math'
import { describe, expect, it } from 'vite-plus/test'

import {
  calculateSyncopation,
  computeMetricVelocity,
  humanizeMetricVelocity,
} from '../../src/metric/syncopation.js'

describe('calculateSyncopation', () => {
  it('returns 0 for empty array', () => {
    expect(calculateSyncopation([])).toBe(0)
  })

  it('returns low value for all downbeats (no syncopation)', () => {
    const steps = [0, 8] // Only strongest beats
    const syncopation = calculateSyncopation(steps)
    // Average strength: (1.0 + 0.8) / 2 = 0.9
    // Syncopation: 1 - 0.9 = 0.1
    expect(syncopation).toBeCloseTo(0.1)
  })

  it('returns high value for all weak beats', () => {
    const steps = [1, 3, 5, 7] // All 16th notes with strength 0.1
    const syncopation = calculateSyncopation(steps)
    // Average strength: 0.1
    // Syncopation: 1 - 0.1 = 0.9
    expect(syncopation).toBeGreaterThan(0.8)
  })

  it('increases with more weak beat notes', () => {
    const onBeat = calculateSyncopation([0, 4, 8, 12])
    const offBeat = calculateSyncopation([2, 6, 10, 14])
    expect(offBeat).toBeGreaterThan(onBeat)
  })

  it('returns moderate value for mixed pattern', () => {
    const steps = [0, 2, 4, 6] // Mix of strong and weak
    const syncopation = calculateSyncopation(steps)
    expect(syncopation).toBeGreaterThan(0.3)
    expect(syncopation).toBeLessThan(0.7)
  })
})

describe('computeMetricVelocity', () => {
  it('returns higher velocity for stronger beats', () => {
    const downbeat = computeMetricVelocity(0, 0.8)
    const weakBeat = computeMetricVelocity(1, 0.8)
    expect(downbeat).toBeGreaterThan(weakBeat)
  })

  it('respects accent strength parameter', () => {
    const noAccent = computeMetricVelocity(0, 0.8, 0)
    const fullAccent = computeMetricVelocity(0, 0.8, 0.5)
    expect(fullAccent).toBeGreaterThan(noAccent)
  })

  it('clamps to 0-1 range', () => {
    const result = computeMetricVelocity(0, 0.9, 0.5)
    expect(result).toBeLessThanOrEqual(1)
    expect(result).toBeGreaterThanOrEqual(0)
  })

  it('handles zero base velocity', () => {
    const result = computeMetricVelocity(0, 0, 0.2)
    expect(result).toBeGreaterThan(0) // Should have accent boost
    expect(result).toBeLessThan(0.3)
  })

  it('applies default accent strength', () => {
    const withDefault = computeMetricVelocity(0, 0.7)
    const explicit = computeMetricVelocity(0, 0.7, 0.2)
    expect(withDefault).toBe(explicit)
  })
})

describe('humanizeMetricVelocity', () => {
  it('adds variance to base velocity', () => {
    const rng1 = new Rng('test-1')
    const rng2 = new Rng('test-2')
    const base = computeMetricVelocity(0, 0.8)
    const humanized1 = humanizeMetricVelocity(0, 0.8, 0.1, rng1)
    const humanized2 = humanizeMetricVelocity(0, 0.8, 0.1, rng2)

    // Different seeds should give different results
    expect(humanized1).not.toBe(humanized2)

    // Should be within variance range of base metric velocity
    expect(Math.abs(humanized1 - base)).toBeLessThanOrEqual(0.1)
  })

  it('produces deterministic results with same seed', () => {
    const rng1 = new Rng('same-seed')
    const rng2 = new Rng('same-seed')
    const v1 = humanizeMetricVelocity(0, 0.8, 0.1, rng1)
    const v2 = humanizeMetricVelocity(0, 0.8, 0.1, rng2)
    expect(v1).toBe(v2)
  })

  it('clamps results to 0-1 range', () => {
    const rng = new Rng('clamp-test')
    // Try to push it over 1
    for (let i = 0; i < 100; i++) {
      const result = humanizeMetricVelocity(0, 0.95, 0.2, rng)
      expect(result).toBeLessThanOrEqual(1)
      expect(result).toBeGreaterThanOrEqual(0)
    }
  })

  it('produces variation around the metric velocity', () => {
    const rng = new Rng('variation-test')
    const results: number[] = []

    for (let i = 0; i < 100; i++) {
      results.push(humanizeMetricVelocity(0, 0.7, 0.1, rng))
    }

    // Check that we get some variation
    const min = Math.min(...results)
    const max = Math.max(...results)
    expect(max - min).toBeGreaterThan(0.01)
  })

  it('respects variance of 0', () => {
    const rng1 = new Rng('no-variance-1')
    const rng2 = new Rng('no-variance-2')
    const v1 = humanizeMetricVelocity(0, 0.8, 0, rng1)
    const v2 = humanizeMetricVelocity(0, 0.8, 0, rng2)
    // With 0 variance, different seeds should still give same result
    expect(v1).toBe(v2)
  })
})
