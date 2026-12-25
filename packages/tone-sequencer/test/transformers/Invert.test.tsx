/**
 * Invert Tests
 *
 * Tests that Invert mirrors numeric pitches around an axis note,
 * passes through string pitches, and clamps results to MIDI range.
 */

import { describe, expect, it } from 'vite-plus/test'
import { Invert } from '../../src/transformers/Invert.js'
import { createNoteEvent, renderTransformer } from './helpers.js'

describe('Invert', () => {
  it('mirrors pitch above the axis to below', () => {
    const { transform, dispose } = renderTransformer(Invert, { axis: 60 })

    const result = transform([createNoteEvent({ pitch: 65 })])

    // 2 * 60 - 65 = 55
    expect(result[0]?.pitch).toBe(55)
    dispose()
  })

  it('mirrors pitch below the axis to above', () => {
    const { transform, dispose } = renderTransformer(Invert, { axis: 60 })

    const result = transform([createNoteEvent({ pitch: 55 })])

    // 2 * 60 - 55 = 65
    expect(result[0]?.pitch).toBe(65)
    dispose()
  })

  it('keeps pitch on the axis unchanged', () => {
    const { transform, dispose } = renderTransformer(Invert, { axis: 60 })

    const result = transform([createNoteEvent({ pitch: 60 })])

    // 2 * 60 - 60 = 60
    expect(result[0]?.pitch).toBe(60)
    dispose()
  })

  it('defaults axis to 60 when not specified', () => {
    const { transform, dispose } = renderTransformer(Invert, {})

    const result = transform([createNoteEvent({ pitch: 72 })])

    // 2 * 60 - 72 = 48
    expect(result[0]?.pitch).toBe(48)
    dispose()
  })

  it('clamps result to MIDI upper bound', () => {
    const { transform, dispose } = renderTransformer(Invert, { axis: 120 })

    const result = transform([createNoteEvent({ pitch: 100 })])

    // 2 * 120 - 100 = 140, clamped to 127
    expect(result[0]?.pitch).toBe(127)
    dispose()
  })

  it('clamps result to MIDI lower bound', () => {
    const { transform, dispose } = renderTransformer(Invert, { axis: 10 })

    const result = transform([createNoteEvent({ pitch: 60 })])

    // 2 * 10 - 60 = -40, clamped to 0
    expect(result[0]?.pitch).toBe(0)
    dispose()
  })

  it('leaves string pitches unchanged', () => {
    const { transform, dispose } = renderTransformer(Invert, { axis: 60 })

    const result = transform([createNoteEvent({ pitch: 'D#5' })])

    expect(result[0]?.pitch).toBe('D#5')
    dispose()
  })

  it('preserves other event properties', () => {
    const { transform, dispose } = renderTransformer(Invert, { axis: 60 })

    const result = transform([
      createNoteEvent({
        pitch: 65,
        time: '2:1:0',
        duration: '0:2:0',
        velocity: 0.9,
      }),
    ])

    expect(result[0]?.time).toBe('2:1:0')
    expect(result[0]?.duration).toBe('0:2:0')
    expect(result[0]?.velocity).toBe(0.9)
    dispose()
  })

  it('returns new event objects without mutating originals', () => {
    const { transform, dispose } = renderTransformer(Invert, { axis: 60 })

    const original = createNoteEvent({ pitch: 65 })
    const result = transform([original])

    expect(result[0]).not.toBe(original)
    expect(original.pitch).toBe(65)
    dispose()
  })

  it('registers with priority 20', () => {
    const { priority, dispose } = renderTransformer(Invert, {})

    expect(priority).toBe(20)
    dispose()
  })
})
