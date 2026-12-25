import { Rng } from '@heygrady/tone-math'
import { describe, expect, it } from 'vite-plus/test'
import {
  applyVelocityVariance,
  maybeGhostNote,
} from '../../src/humanization/ghost.js'

describe('maybeGhostNote', () => {
  it('returns null when probability check fails', () => {
    const rng = new Rng('test')
    const result = maybeGhostNote(60, [58, 62], rng, 0)
    expect(result).toBeNull()
  })

  it('returns null when previousMidi is null', () => {
    const rng = new Rng('test')
    const result = maybeGhostNote(null, [58, 62], rng, 1)
    expect(result).toBeNull()
  })

  it('returns null when no available pitches', () => {
    const rng = new Rng('test')
    const result = maybeGhostNote(60, [], rng, 1)
    expect(result).toBeNull()
  })

  it('returns null when no neighbor pitches within range', () => {
    const rng = new Rng('test')
    // Pitches too far from 60
    const result = maybeGhostNote(60, [50, 70], rng, 1)
    expect(result).toBeNull()
  })

  it('returns ghost note from neighbor pitches', () => {
    const rng = new Rng('ghost-neighbor')
    const result = maybeGhostNote(60, [58, 59, 61, 62], rng, 1)

    expect(result).not.toBeNull()
    expect(result?.pitch).toBeGreaterThanOrEqual(58)
    expect(result?.pitch).toBeLessThanOrEqual(62)
    expect(result?.pitch).not.toBe(60) // Not same as previous
    expect(result?.durationSteps).toBe(1)
    expect(result?.velocity).toBeGreaterThanOrEqual(0.3)
    expect(result?.velocity).toBeLessThanOrEqual(0.4)
  })

  it('excludes the previous pitch from selection', () => {
    // With probability 1, should always get a ghost note if valid neighbors exist
    for (let i = 0; i < 100; i++) {
      const rng = new Rng(`test-${i}`)
      const result = maybeGhostNote(60, [59, 60, 61], rng, 1)

      if (result !== null) {
        expect(result.pitch).not.toBe(60)
      }
    }
  })

  it('is reproducible with seeded RNG', () => {
    const rng1 = new Rng('seed')
    const rng2 = new Rng('seed')

    const result1 = maybeGhostNote(60, [58, 59, 61, 62], rng1, 0.5)
    const result2 = maybeGhostNote(60, [58, 59, 61, 62], rng2, 0.5)

    expect(result1).toEqual(result2)
  })
})

describe('applyVelocityVariance', () => {
  it('returns base velocity when variance is 0', () => {
    const rng = new Rng('test')
    expect(applyVelocityVariance(0.8, 0, rng)).toBe(0.8)
  })

  it('varies velocity within range', () => {
    const rng = new Rng('test')
    for (let i = 0; i < 100; i++) {
      const v = applyVelocityVariance(0.8, 0.1, rng)
      expect(v).toBeGreaterThanOrEqual(0.7)
      expect(v).toBeLessThanOrEqual(0.9)
    }
  })

  it('clamps to 0-1 range at high end', () => {
    const rng = new Rng('test')
    for (let i = 0; i < 100; i++) {
      const v = applyVelocityVariance(0.95, 0.2, rng)
      expect(v).toBeLessThanOrEqual(1)
      expect(v).toBeGreaterThanOrEqual(0)
    }
  })

  it('clamps to 0-1 range at low end', () => {
    const rng = new Rng('test')
    for (let i = 0; i < 100; i++) {
      const v = applyVelocityVariance(0.05, 0.2, rng)
      expect(v).toBeLessThanOrEqual(1)
      expect(v).toBeGreaterThanOrEqual(0)
    }
  })

  it('is reproducible with seeded RNG', () => {
    const rng1 = new Rng('seed')
    const rng2 = new Rng('seed')

    const results1: number[] = []
    const results2: number[] = []

    for (let i = 0; i < 50; i++) {
      results1.push(applyVelocityVariance(0.8, 0.1, rng1))
      results2.push(applyVelocityVariance(0.8, 0.1, rng2))
    }

    expect(results1).toEqual(results2)
  })

  it('centers variance around base velocity', () => {
    const rng = new Rng('test')
    let total = 0

    for (let i = 0; i < 1000; i++) {
      total += applyVelocityVariance(0.5, 0.1, rng)
    }

    const average = total / 1000
    // Should be close to 0.5 (within ~0.02)
    expect(average).toBeGreaterThan(0.48)
    expect(average).toBeLessThan(0.52)
  })
})
