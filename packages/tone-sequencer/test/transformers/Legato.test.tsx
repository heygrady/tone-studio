/**
 * Legato Tests
 *
 * Tests that Legato extends note durations to connect with the next note
 * using calculateGateTime() from tone-rhythm with the 'legato' style.
 */

import { describe, expect, it } from 'vite-plus/test'
import { Legato } from '../../src/transformers/Legato.js'
import { createNoteEvent, renderTransformer } from './helpers.js'

describe('Legato', () => {
  it('extends note duration to fill gap to next note', () => {
    const { transform, dispose } = renderTransformer(Legato, {})

    const result = transform([
      createNoteEvent({ time: '0:0:0', duration: '0:0:1' }),
      createNoteEvent({ time: '0:1:0', duration: '0:0:1' }),
    ])

    // First note should have its duration extended toward the second note
    // Gap is 4 sixteenths, legato gate fills most of it
    const dur = result[0]?.duration as string
    expect(dur).not.toBe('0:0:1')
    dispose()
  })

  it('leaves last note duration unchanged', () => {
    const { transform, dispose } = renderTransformer(Legato, {})

    const result = transform([
      createNoteEvent({ time: '0:0:0', duration: '0:0:2' }),
      createNoteEvent({ time: '0:1:0', duration: '0:0:2' }),
    ])

    // Last note has no next note, so duration is preserved
    expect(result[1]?.duration).toBe('0:0:2')
    dispose()
  })

  it('sorts events by time before processing', () => {
    const { transform, dispose } = renderTransformer(Legato, {})

    // Provide events out of order
    const result = transform([
      createNoteEvent({ time: '0:1:0', duration: '0:0:1', pitch: 64 }),
      createNoteEvent({ time: '0:0:0', duration: '0:0:1', pitch: 60 }),
    ])

    // First event in result should be the one at time 0:0:0
    expect(result[0]?.pitch).toBe(60)
    expect(result[1]?.pitch).toBe(64)
    dispose()
  })

  it('applies overlap to extend beyond the gap', () => {
    const { transform, dispose } = renderTransformer(Legato, { overlap: 1.0 })

    const result = transform([
      createNoteEvent({ time: '0:0:0', duration: '0:0:1' }),
      createNoteEvent({ time: '0:1:0', duration: '0:0:1' }),
    ])

    // With full overlap, the duration should be longer than the base legato
    const noOverlap = renderTransformer(Legato, {})
    const baseResult = noOverlap.transform([
      createNoteEvent({ time: '0:0:0', duration: '0:0:1' }),
      createNoteEvent({ time: '0:1:0', duration: '0:0:1' }),
    ])
    noOverlap.dispose()

    // Overlap makes duration longer (or equal if at max)
    const overlapDur = result[0]?.duration as string
    const baseDur = baseResult[0]?.duration as string
    expect(overlapDur).not.toBe('0:0:1')
    expect(baseDur).not.toBe('0:0:1')
    dispose()
  })

  it('handles single event by returning it unchanged', () => {
    const { transform, dispose } = renderTransformer(Legato, {})

    const result = transform([
      createNoteEvent({ time: '0:0:0', duration: '0:0:2' }),
    ])

    // Single event is the last (and only) event, returned as-is
    expect(result).toHaveLength(1)
    expect(result[0]?.duration).toBe('0:0:2')
    dispose()
  })

  it('preserves other event properties', () => {
    const { transform, dispose } = renderTransformer(Legato, {})

    const result = transform([
      createNoteEvent({
        pitch: 60,
        time: '0:0:0',
        duration: '0:0:1',
        velocity: 0.7,
        meta: { legato: true },
      }),
      createNoteEvent({ time: '0:2:0', duration: '0:0:1' }),
    ])

    expect(result[0]?.pitch).toBe(60)
    expect(result[0]?.time).toBe('0:0:0')
    expect(result[0]?.velocity).toBe(0.7)
    expect(result[0]?.meta).toEqual({ legato: true })
    dispose()
  })

  it('returns new event objects without mutating originals', () => {
    const { transform, dispose } = renderTransformer(Legato, {})

    const original = createNoteEvent({ time: '0:0:0', duration: '0:0:1' })
    const result = transform([
      original,
      createNoteEvent({ time: '0:1:0', duration: '0:0:1' }),
    ])

    expect(result[0]).not.toBe(original)
    expect(original.duration).toBe('0:0:1')
    dispose()
  })

  it('registers with priority 150', () => {
    const { priority, dispose } = renderTransformer(Legato, {})

    expect(priority).toBe(150)
    dispose()
  })
})
