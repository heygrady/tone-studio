/**
 * Velocity Tests
 *
 * Tests that Velocity scales, offsets, overrides, and clamps velocity values.
 * Uses clamp() from tone-math for bounds safety.
 */

import { describe, expect, it } from 'vite-plus/test'
import { Velocity } from '../../src/transformers/Velocity.js'
import { createNoteEvent, renderTransformer } from './helpers.js'

describe('Velocity', () => {
  it('scales velocity by the given factor', () => {
    const { transform, dispose } = renderTransformer(Velocity, { scale: 0.5 })

    const result = transform([createNoteEvent({ velocity: 0.8 })])

    expect(result[0]?.velocity).toBe(0.4)
    dispose()
  })

  it('adds offset to velocity', () => {
    const { transform, dispose } = renderTransformer(Velocity, { offset: 0.1 })

    const result = transform([createNoteEvent({ velocity: 0.5 })])

    expect(result[0]?.velocity).toBeCloseTo(0.6)
    dispose()
  })

  it('overrides velocity with set value', () => {
    const { transform, dispose } = renderTransformer(Velocity, { set: 0.3 })

    const result = transform([createNoteEvent({ velocity: 0.9 })])

    expect(result[0]?.velocity).toBe(0.3)
    dispose()
  })

  it('applies scale after set', () => {
    const { transform, dispose } = renderTransformer(Velocity, {
      set: 0.5,
      scale: 2,
    })

    const result = transform([createNoteEvent({ velocity: 0.1 })])

    expect(result[0]?.velocity).toBe(1.0)
    dispose()
  })

  it('applies offset after scale', () => {
    const { transform, dispose } = renderTransformer(Velocity, {
      scale: 0.5,
      offset: 0.1,
    })

    const result = transform([createNoteEvent({ velocity: 0.8 })])

    // 0.8 * 0.5 = 0.4, + 0.1 = 0.5
    expect(result[0]?.velocity).toBeCloseTo(0.5)
    dispose()
  })

  it('clamps velocity to min floor', () => {
    const { transform, dispose } = renderTransformer(Velocity, {
      scale: 0.1,
      min: 0.2,
    })

    const result = transform([createNoteEvent({ velocity: 0.5 })])

    // 0.5 * 0.1 = 0.05, clamped to min 0.2
    expect(result[0]?.velocity).toBe(0.2)
    dispose()
  })

  it('clamps velocity to max ceiling', () => {
    const { transform, dispose } = renderTransformer(Velocity, {
      scale: 2,
      max: 0.9,
    })

    const result = transform([createNoteEvent({ velocity: 0.8 })])

    // 0.8 * 2 = 1.6, clamped to max 0.9
    expect(result[0]?.velocity).toBe(0.9)
    dispose()
  })

  it('clamps to 0-1 range by default', () => {
    const { transform, dispose } = renderTransformer(Velocity, { offset: -2 })

    const result = transform([createNoteEvent({ velocity: 0.5 })])

    // 0.5 + (-2) = -1.5, clamped to 0
    expect(result[0]?.velocity).toBe(0)
    dispose()
  })

  it('passes through velocity unchanged when no props specified', () => {
    const { transform, dispose } = renderTransformer(Velocity, {})

    const result = transform([createNoteEvent({ velocity: 0.7 })])

    expect(result[0]?.velocity).toBe(0.7)
    dispose()
  })

  it('preserves other event properties', () => {
    const { transform, dispose } = renderTransformer(Velocity, { set: 0.5 })

    const result = transform([
      createNoteEvent({
        pitch: 60,
        time: '1:0:0',
        duration: '0:1:0',
        velocity: 0.8,
        meta: { channel: 2 },
      }),
    ])

    expect(result[0]?.pitch).toBe(60)
    expect(result[0]?.time).toBe('1:0:0')
    expect(result[0]?.duration).toBe('0:1:0')
    expect(result[0]?.meta).toEqual({ channel: 2 })
    dispose()
  })

  it('transforms multiple events in a batch', () => {
    const { transform, dispose } = renderTransformer(Velocity, { scale: 0.5 })

    const result = transform([
      createNoteEvent({ velocity: 0.8 }),
      createNoteEvent({ velocity: 0.6 }),
      createNoteEvent({ velocity: 0.4 }),
    ])

    expect(result).toHaveLength(3)
    expect(result[0]?.velocity).toBe(0.4)
    expect(result[1]?.velocity).toBe(0.3)
    expect(result[2]?.velocity).toBe(0.2)
    dispose()
  })

  it('returns new event objects without mutating originals', () => {
    const { transform, dispose } = renderTransformer(Velocity, { scale: 0.5 })

    const original = createNoteEvent({ velocity: 0.8 })
    const result = transform([original])

    expect(result[0]).not.toBe(original)
    expect(original.velocity).toBe(0.8)
    dispose()
  })

  it('registers with priority 250', () => {
    const { priority, dispose } = renderTransformer(Velocity, {})

    expect(priority).toBe(250)
    dispose()
  })
})
