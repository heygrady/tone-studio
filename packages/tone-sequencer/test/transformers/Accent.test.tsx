/**
 * Accent Tests
 *
 * Tests that Accent boosts velocity on metrically strong positions
 * using computeMetricVelocity() from tone-rhythm, and supports custom
 * accent positions.
 */

import { describe, expect, it } from 'vite-plus/test'
import { Accent } from '../../src/transformers/Accent.js'
import { createNoteEvent, renderTransformer } from './helpers.js'

describe('Accent', () => {
  it('boosts velocity on downbeat using metric strength', () => {
    const { transform, dispose } = renderTransformer(Accent, { strength: 0.5 })

    // Step 0 is the strongest metric position (downbeat)
    const result = transform([
      createNoteEvent({ time: '0:0:0', velocity: 0.5 }),
    ])

    expect(result[0]?.velocity).toBeGreaterThan(0.5)
    dispose()
  })

  it('produces less accent on weak beat positions', () => {
    const { transform, dispose } = renderTransformer(Accent, { strength: 0.5 })

    const downbeat = transform([
      createNoteEvent({ time: '0:0:0', velocity: 0.5 }),
    ])
    const weakBeat = transform([
      createNoteEvent({ time: '0:0:3', velocity: 0.5 }),
    ])

    // Downbeat should have stronger accent than an off-beat
    expect(downbeat[0]?.velocity).toBeGreaterThanOrEqual(
      weakBeat[0]?.velocity ?? 0
    )
    dispose()
  })

  it('caps velocity at 1.0', () => {
    const { transform, dispose } = renderTransformer(Accent, { strength: 1.0 })

    const result = transform([
      createNoteEvent({ time: '0:0:0', velocity: 0.95 }),
    ])

    expect(result[0]?.velocity).toBeLessThanOrEqual(1.0)
    dispose()
  })

  it('accents custom positions when positions prop is provided', () => {
    const { transform, dispose } = renderTransformer(Accent, {
      strength: 0.3,
      positions: [0, 4, 8, 12],
    })

    // Step 0 is in the custom positions array
    const result = transform([
      createNoteEvent({ time: '0:0:0', velocity: 0.5 }),
    ])

    expect(result[0]?.velocity).toBe(0.8) // 0.5 + 0.3 = 0.8
    dispose()
  })

  it('does not accent positions outside custom positions array', () => {
    const { transform, dispose } = renderTransformer(Accent, {
      strength: 0.3,
      positions: [0, 4, 8, 12],
    })

    // Step 2 is not in the custom positions array
    const result = transform([
      createNoteEvent({ time: '0:0:2', velocity: 0.5 }),
    ])

    expect(result[0]?.velocity).toBe(0.5) // unchanged
    dispose()
  })

  it('clamps custom accent velocity to 1.0', () => {
    const { transform, dispose } = renderTransformer(Accent, {
      strength: 0.5,
      positions: [0],
    })

    const result = transform([
      createNoteEvent({ time: '0:0:0', velocity: 0.9 }),
    ])

    expect(result[0]?.velocity).toBe(1.0) // min(1, 0.9 + 0.5)
    dispose()
  })

  it('handles events at different bar positions', () => {
    const { transform, dispose } = renderTransformer(Accent, {
      strength: 0.3,
      positions: [0],
    })

    // 1:0:0 = 16 sixteenths, step = 16 % 16 = 0 → accented
    const result = transform([
      createNoteEvent({ time: '1:0:0', velocity: 0.5 }),
    ])

    expect(result[0]?.velocity).toBe(0.8)
    dispose()
  })

  it('preserves other event properties', () => {
    const { transform, dispose } = renderTransformer(Accent, { strength: 0.2 })

    const result = transform([
      createNoteEvent({
        pitch: 48,
        time: '0:0:0',
        duration: '0:1:0',
        velocity: 0.6,
        meta: { drum: 'kick' },
      }),
    ])

    expect(result[0]?.pitch).toBe(48)
    expect(result[0]?.duration).toBe('0:1:0')
    expect(result[0]?.meta).toEqual({ drum: 'kick' })
    dispose()
  })

  it('transforms multiple events in a batch', () => {
    const { transform, dispose } = renderTransformer(Accent, {
      strength: 0.2,
      positions: [0],
    })

    const result = transform([
      createNoteEvent({ time: '0:0:0', velocity: 0.5 }), // accented
      createNoteEvent({ time: '0:0:2', velocity: 0.5 }), // not accented
    ])

    expect(result).toHaveLength(2)
    expect(result[0]?.velocity).toBe(0.7) // 0.5 + 0.2
    expect(result[1]?.velocity).toBe(0.5) // unchanged
    dispose()
  })

  it('registers with priority 260', () => {
    const { priority, dispose } = renderTransformer(Accent, { strength: 0.5 })

    expect(priority).toBe(260)
    dispose()
  })
})
