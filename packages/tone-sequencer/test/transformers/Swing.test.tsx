/**
 * Swing Tests
 *
 * Tests that Swing delays off-beat notes using swingOffset() from tone-rhythm,
 * leaves on-beat notes unchanged, and uses the correct priority.
 */

import { describe, expect, it } from 'vite-plus/test'
import { Swing } from '../../src/transformers/Swing.js'
import { createNoteEvent, renderTransformer } from './helpers.js'

describe('Swing', () => {
  it('delays swing position with default resolution (16th grid)', () => {
    const { transform, dispose } = renderTransformer(Swing, { amount: 1.0 })

    // Step 2 is a swing position in 16th grid. Full swing = 1/3 offset.
    // 0:0:2 = 2 sixteenths → 2 + 1/3 ≈ 2.333 sixteenths
    const result = transform([createNoteEvent({ time: '0:0:2' })])

    const pos = result[0]?.time as string
    expect(pos).not.toBe('0:0:2')
    dispose()
  })

  it('leaves on-beat positions unchanged', () => {
    const { transform, dispose } = renderTransformer(Swing, { amount: 1.0 })

    // Step 0 is on-beat, not a swing position
    const result = transform([createNoteEvent({ time: '0:0:0' })])

    expect(result[0]?.time).toBe('0:0:0')
    dispose()
  })

  it('leaves non-swing 16th positions unchanged', () => {
    const { transform, dispose } = renderTransformer(Swing, { amount: 1.0 })

    // Step 1 is not a swing position in 16th grid (swing positions: 2,6,10,14)
    const result = transform([createNoteEvent({ time: '0:0:1' })])

    expect(result[0]?.time).toBe('0:0:1')
    dispose()
  })

  it('produces no offset when amount is 0', () => {
    const { transform, dispose } = renderTransformer(Swing, { amount: 0 })

    // Even at a swing position, amount=0 means no offset
    const result = transform([createNoteEvent({ time: '0:0:2' })])

    expect(result[0]?.time).toBe('0:0:2')
    dispose()
  })

  it('delays beat-2 swing position (step 6)', () => {
    const { transform, dispose } = renderTransformer(Swing, { amount: 1.0 })

    // 0:1:2 = 4+2 = 6 sixteenths (swing position in 16th grid)
    const result = transform([createNoteEvent({ time: '0:1:2' })])

    expect(result[0]?.time).not.toBe('0:1:2')
    dispose()
  })

  it('swings with 8th-note resolution', () => {
    const { transform, dispose } = renderTransformer(Swing, {
      amount: 1.0,
      resolution: 8,
    })

    // Step 1 is a swing position in 8th grid (swing positions: 1,3,5,7)
    const result = transform([createNoteEvent({ time: '0:0:1' })])

    expect(result[0]?.time).not.toBe('0:0:1')
    dispose()
  })

  it('does not swing step 2 with 8th-note resolution', () => {
    const { transform, dispose } = renderTransformer(Swing, {
      amount: 1.0,
      resolution: 8,
    })

    // Step 2 is NOT a swing position in 8th grid
    const result = transform([createNoteEvent({ time: '0:0:2' })])

    expect(result[0]?.time).toBe('0:0:2')
    dispose()
  })

  it('passes through events with non-string time', () => {
    const { transform, dispose } = renderTransformer(Swing, { amount: 0.5 })

    const event = createNoteEvent({ time: 1.5 })
    const result = transform([event])

    expect(result[0]?.time).toBe(1.5)
    dispose()
  })

  it('preserves other event properties', () => {
    const { transform, dispose } = renderTransformer(Swing, { amount: 1.0 })

    const result = transform([
      createNoteEvent({
        pitch: 48,
        time: '0:0:2',
        duration: '0:0:2',
        velocity: 0.7,
      }),
    ])

    expect(result[0]?.pitch).toBe(48)
    expect(result[0]?.duration).toBe('0:0:2')
    expect(result[0]?.velocity).toBe(0.7)
    dispose()
  })

  it('returns new event objects for swung notes without mutating originals', () => {
    const { transform, dispose } = renderTransformer(Swing, { amount: 1.0 })

    const original = createNoteEvent({ time: '0:0:2' })
    const result = transform([original])

    expect(result[0]).not.toBe(original)
    expect(original.time).toBe('0:0:2')
    dispose()
  })

  it('returns same event object when no swing applied', () => {
    const { transform, dispose } = renderTransformer(Swing, { amount: 1.0 })

    // Step 0 is not a swing position → offset=0 → returns original event
    const original = createNoteEvent({ time: '0:0:0' })
    const result = transform([original])

    expect(result[0]).toBe(original)
    dispose()
  })

  it('registers with priority 120', () => {
    const { priority, dispose } = renderTransformer(Swing, { amount: 0.3 })

    expect(priority).toBe(120)
    dispose()
  })
})
