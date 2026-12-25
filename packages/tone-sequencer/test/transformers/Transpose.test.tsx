/**
 * Transpose Tests
 *
 * Tests that Transpose shifts numeric pitches by semitones,
 * passes through string pitches, and uses the correct priority.
 */

import { describe, expect, it } from 'vite-plus/test'
import { Transpose } from '../../src/transformers/Transpose.js'
import { createNoteEvent, renderTransformer } from './helpers.js'

describe('Transpose', () => {
  it('shifts numeric pitch up by positive semitones', () => {
    const { transform, dispose } = renderTransformer(Transpose, {
      semitones: 12,
    })

    const result = transform([createNoteEvent({ pitch: 60 })])

    expect(result[0]?.pitch).toBe(72)
    dispose()
  })

  it('shifts numeric pitch down by negative semitones', () => {
    const { transform, dispose } = renderTransformer(Transpose, {
      semitones: -7,
    })

    const result = transform([createNoteEvent({ pitch: 60 })])

    expect(result[0]?.pitch).toBe(53)
    dispose()
  })

  it('leaves string pitches unchanged', () => {
    const { transform, dispose } = renderTransformer(Transpose, {
      semitones: 5,
    })

    const result = transform([createNoteEvent({ pitch: 'C4' })])

    expect(result[0]?.pitch).toBe('C4')
    dispose()
  })

  it('clamps transposed pitch to MIDI range 0-127', () => {
    const { transform, dispose } = renderTransformer(Transpose, {
      semitones: 20,
    })

    const result = transform([createNoteEvent({ pitch: 120 })])

    expect(result[0]?.pitch).toBe(127)
    dispose()
  })

  it('clamps transposed pitch at lower bound', () => {
    const { transform, dispose } = renderTransformer(Transpose, {
      semitones: -50,
    })

    const result = transform([createNoteEvent({ pitch: 10 })])

    expect(result[0]?.pitch).toBe(0)
    dispose()
  })

  it('preserves other event properties', () => {
    const { transform, dispose } = renderTransformer(Transpose, {
      semitones: 3,
    })

    const result = transform([
      createNoteEvent({
        pitch: 60,
        time: '1:2:3',
        duration: '0:0:2',
        velocity: 0.6,
        meta: { channel: 1 },
      }),
    ])

    expect(result[0]?.time).toBe('1:2:3')
    expect(result[0]?.duration).toBe('0:0:2')
    expect(result[0]?.velocity).toBe(0.6)
    expect(result[0]?.meta).toEqual({ channel: 1 })
    dispose()
  })

  it('transforms multiple events in a batch', () => {
    const { transform, dispose } = renderTransformer(Transpose, {
      semitones: 5,
    })

    const result = transform([
      createNoteEvent({ pitch: 60 }),
      createNoteEvent({ pitch: 64 }),
      createNoteEvent({ pitch: 67 }),
    ])

    expect(result).toHaveLength(3)
    expect(result[0]?.pitch).toBe(65)
    expect(result[1]?.pitch).toBe(69)
    expect(result[2]?.pitch).toBe(72)
    dispose()
  })

  it('returns new event objects without mutating originals', () => {
    const { transform, dispose } = renderTransformer(Transpose, {
      semitones: 1,
    })

    const original = createNoteEvent({ pitch: 60 })
    const result = transform([original])

    expect(result[0]).not.toBe(original)
    expect(original.pitch).toBe(60)
    dispose()
  })

  it('registers with priority 10', () => {
    const { priority, dispose } = renderTransformer(Transpose, {
      semitones: 0,
    })

    expect(priority).toBe(10)
    dispose()
  })
})
