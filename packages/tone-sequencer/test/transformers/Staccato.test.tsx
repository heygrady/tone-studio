/**
 * Staccato Tests
 *
 * Tests that Staccato shortens note durations using calculateGateTime()
 * from tone-rhythm with the 'staccato' style.
 */

import { describe, expect, it } from 'vite-plus/test'
import { Staccato } from '../../src/transformers/Staccato.js'
import { createNoteEvent, renderTransformer } from './helpers.js'

describe('Staccato', () => {
  it('shortens note duration with default staccato gate', () => {
    const { transform, dispose } = renderTransformer(Staccato, {})

    const result = transform([
      createNoteEvent({ duration: '0:1:0' }), // 4 sixteenths
    ])

    // Staccato should shorten the duration
    expect(result[0]?.duration).not.toBe('0:1:0')
    dispose()
  })

  it('applies custom gate multiplier when provided', () => {
    const { transform, dispose } = renderTransformer(Staccato, { gate: 0.5 })

    const result = transform([
      createNoteEvent({ duration: '0:1:0' }), // 4 sixteenths
    ])

    // 4 * 0.5 = 2 sixteenths = 0:0:2
    expect(result[0]?.duration).toBe('0:0:2')
    dispose()
  })

  it('enforces minimum duration of 0.25 sixteenths', () => {
    const { transform, dispose } = renderTransformer(Staccato, { gate: 0.01 })

    const result = transform([
      createNoteEvent({ duration: '0:0:1' }), // 1 sixteenth
    ])

    // 1 * 0.01 = 0.01, clamped to 0.25 sixteenths
    const dur = result[0]?.duration as string
    expect(dur).not.toBe('0:0:0') // Not zero
    dispose()
  })

  it('uses calculateGateTime staccato style when no gate prop', () => {
    const { transform, dispose } = renderTransformer(Staccato, {})

    const result = transform([
      createNoteEvent({ duration: '0:2:0' }), // 8 sixteenths
    ])

    // Should be shorter than original but non-zero
    const dur = result[0]?.duration as string
    expect(dur).not.toBe('0:2:0')
    expect(dur).not.toBe('0:0:0')
    dispose()
  })

  it('processes multiple events independently', () => {
    const { transform, dispose } = renderTransformer(Staccato, { gate: 0.5 })

    const result = transform([
      createNoteEvent({ duration: '0:1:0' }), // 4 * 0.5 = 2
      createNoteEvent({ duration: '0:2:0' }), // 8 * 0.5 = 4
    ])

    expect(result).toHaveLength(2)
    expect(result[0]?.duration).toBe('0:0:2')
    expect(result[1]?.duration).toBe('0:1:0')
    dispose()
  })

  it('preserves other event properties', () => {
    const { transform, dispose } = renderTransformer(Staccato, { gate: 0.5 })

    const result = transform([
      createNoteEvent({
        pitch: 72,
        time: '1:0:0',
        duration: '0:1:0',
        velocity: 0.9,
        meta: { articulation: 'staccato' },
      }),
    ])

    expect(result[0]?.pitch).toBe(72)
    expect(result[0]?.time).toBe('1:0:0')
    expect(result[0]?.velocity).toBe(0.9)
    expect(result[0]?.meta).toEqual({ articulation: 'staccato' })
    dispose()
  })

  it('returns new event objects without mutating originals', () => {
    const { transform, dispose } = renderTransformer(Staccato, { gate: 0.5 })

    const original = createNoteEvent({ duration: '0:1:0' })
    const result = transform([original])

    expect(result[0]).not.toBe(original)
    expect(original.duration).toBe('0:1:0')
    dispose()
  })

  it('registers with priority 160', () => {
    const { priority, dispose } = renderTransformer(Staccato, {})

    expect(priority).toBe(160)
    dispose()
  })
})
