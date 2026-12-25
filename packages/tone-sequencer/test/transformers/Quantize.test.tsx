/**
 * Quantize Tests
 *
 * Tests that Quantize snaps event times to a grid with configurable strength,
 * preserves non-string times, and uses the correct priority.
 */

import { describe, expect, it } from 'vite-plus/test'
import { Quantize } from '../../src/transformers/Quantize.js'
import { createNoteEvent, renderTransformer } from './helpers.js'

describe('Quantize', () => {
  it('snaps time to quarter-note grid at full strength', () => {
    const { transform, dispose } = renderTransformer(Quantize, {
      grid: '4n',
      strength: 1,
    })

    // 0:0:3 = 3 sixteenths. round(3/4)*4 = 4 sixteenths = 0:1:0
    const result = transform([createNoteEvent({ time: '0:0:3' })])

    expect(result[0]?.time).toBe('0:1:0')
    dispose()
  })

  it('snaps time down to nearest grid line', () => {
    const { transform, dispose } = renderTransformer(Quantize, {
      grid: '4n',
      strength: 1,
    })

    // 0:0:1 = 1 sixteenth. round(1/4)*4 = 0 sixteenths = 0:0:0
    const result = transform([createNoteEvent({ time: '0:0:1' })])

    expect(result[0]?.time).toBe('0:0:0')
    dispose()
  })

  it('snaps time that is exactly on grid unchanged', () => {
    const { transform, dispose } = renderTransformer(Quantize, {
      grid: '4n',
      strength: 1,
    })

    const result = transform([createNoteEvent({ time: '0:2:0' })])

    // 0:2:0 = 8 sixteenths. round(8/4)*4 = 8 = 0:2:0
    expect(result[0]?.time).toBe('0:2:0')
    dispose()
  })

  it('applies partial quantization with strength less than 1', () => {
    const { transform, dispose } = renderTransformer(Quantize, {
      grid: '4n',
      strength: 0.5,
    })

    // 0:0:2 = 2 sixteenths. round(2/4)*4 = round(0.5)*4 = 1*4 = 4.
    // lerp(2, 4, 0.5) = 2 + (4-2)*0.5 = 3 sixteenths = 0:0:3
    const result = transform([createNoteEvent({ time: '0:0:2' })])

    expect(result[0]?.time).toBe('0:0:3')
    dispose()
  })

  it('does not change time when strength is 0', () => {
    const { transform, dispose } = renderTransformer(Quantize, {
      grid: '4n',
      strength: 0,
    })

    // lerp(original, quantized, 0) = original
    const result = transform([createNoteEvent({ time: '0:0:3' })])

    expect(result[0]?.time).toBe('0:0:3')
    dispose()
  })

  it('defaults strength to 1 when not specified', () => {
    const { transform, dispose } = renderTransformer(Quantize, { grid: '4n' })

    // 0:0:3 = 3 sixteenths → round(3/4)*4 = 4 = 0:1:0
    const result = transform([createNoteEvent({ time: '0:0:3' })])

    expect(result[0]?.time).toBe('0:1:0')
    dispose()
  })

  it('snaps to eighth-note grid', () => {
    const { transform, dispose } = renderTransformer(Quantize, {
      grid: '8n',
      strength: 1,
    })

    // 0:0:3 = 3 sixteenths. gridSize=2. round(3/2)*2 = 4 = 0:1:0
    const result = transform([createNoteEvent({ time: '0:0:3' })])

    expect(result[0]?.time).toBe('0:1:0')
    dispose()
  })

  it('snaps to sixteenth-note grid (identity for integer positions)', () => {
    const { transform, dispose } = renderTransformer(Quantize, {
      grid: '16n',
      strength: 1,
    })

    // gridSize=1. round(3/1)*1 = 3 = 0:0:3 (unchanged)
    const result = transform([createNoteEvent({ time: '0:0:3' })])

    expect(result[0]?.time).toBe('0:0:3')
    dispose()
  })

  it('passes through events with non-string time', () => {
    const { transform, dispose } = renderTransformer(Quantize, {
      grid: '4n',
      strength: 1,
    })

    const event = createNoteEvent({ time: 0.5 })
    const result = transform([event])

    expect(result[0]?.time).toBe(0.5)
    dispose()
  })

  it('preserves other event properties', () => {
    const { transform, dispose } = renderTransformer(Quantize, {
      grid: '4n',
      strength: 1,
    })

    const result = transform([
      createNoteEvent({
        pitch: 72,
        time: '0:0:3',
        duration: '0:1:0',
        velocity: 0.5,
      }),
    ])

    expect(result[0]?.pitch).toBe(72)
    expect(result[0]?.duration).toBe('0:1:0')
    expect(result[0]?.velocity).toBe(0.5)
    dispose()
  })

  it('returns new event objects without mutating originals', () => {
    const { transform, dispose } = renderTransformer(Quantize, {
      grid: '4n',
      strength: 1,
    })

    const original = createNoteEvent({ time: '0:0:3' })
    const result = transform([original])

    expect(result[0]).not.toBe(original)
    expect(original.time).toBe('0:0:3')
    dispose()
  })

  it('registers with priority 100', () => {
    const { priority, dispose } = renderTransformer(Quantize, { grid: '4n' })

    expect(priority).toBe(100)
    dispose()
  })
})
