/**
 * Filter Tests
 *
 * Tests that Filter removes events based on pitch range, velocity range,
 * and probabilistic filtering using shouldTrigger() from tone-rhythm
 * with Rng from tone-math for deterministic randomness.
 */

import { describe, expect, it } from 'vite-plus/test'
import { Filter } from '../../src/transformers/Filter.js'
import { createNoteEvent, renderTransformer } from './helpers.js'

describe('Filter', () => {
  it('keeps events within pitch range', () => {
    const { transform, dispose } = renderTransformer(Filter, {
      pitchRange: { min: 48, max: 72 },
    })

    const result = transform([
      createNoteEvent({ pitch: 60 }),
      createNoteEvent({ pitch: 36 }),
      createNoteEvent({ pitch: 84 }),
    ])

    expect(result).toHaveLength(1)
    expect(result[0]?.pitch).toBe(60)
    dispose()
  })

  it('keeps events at pitch range boundaries', () => {
    const { transform, dispose } = renderTransformer(Filter, {
      pitchRange: { min: 48, max: 72 },
    })

    const result = transform([
      createNoteEvent({ pitch: 48 }),
      createNoteEvent({ pitch: 72 }),
    ])

    expect(result).toHaveLength(2)
    dispose()
  })

  it('passes through string pitches regardless of pitch range', () => {
    const { transform, dispose } = renderTransformer(Filter, {
      pitchRange: { min: 48, max: 72 },
    })

    const result = transform([createNoteEvent({ pitch: 'C2' })])

    // String pitches bypass the pitch range check
    expect(result).toHaveLength(1)
    dispose()
  })

  it('keeps events within velocity range', () => {
    const { transform, dispose } = renderTransformer(Filter, {
      velocityRange: { min: 0.3, max: 0.8 },
    })

    const result = transform([
      createNoteEvent({ velocity: 0.5 }),
      createNoteEvent({ velocity: 0.1 }),
      createNoteEvent({ velocity: 0.95 }),
    ])

    expect(result).toHaveLength(1)
    expect(result[0]?.velocity).toBe(0.5)
    dispose()
  })

  it('keeps events at velocity range boundaries', () => {
    const { transform, dispose } = renderTransformer(Filter, {
      velocityRange: { min: 0.3, max: 0.8 },
    })

    const result = transform([
      createNoteEvent({ velocity: 0.3 }),
      createNoteEvent({ velocity: 0.8 }),
    ])

    expect(result).toHaveLength(2)
    dispose()
  })

  it('combines pitch and velocity filters', () => {
    const { transform, dispose } = renderTransformer(Filter, {
      pitchRange: { min: 48, max: 72 },
      velocityRange: { min: 0.3, max: 0.8 },
    })

    const result = transform([
      createNoteEvent({ pitch: 60, velocity: 0.5 }), // passes both
      createNoteEvent({ pitch: 36, velocity: 0.5 }), // fails pitch
      createNoteEvent({ pitch: 60, velocity: 0.1 }), // fails velocity
      createNoteEvent({ pitch: 36, velocity: 0.1 }), // fails both
    ])

    expect(result).toHaveLength(1)
    expect(result[0]?.pitch).toBe(60)
    expect(result[0]?.velocity).toBe(0.5)
    dispose()
  })

  it('probability 1.0 keeps all events', () => {
    const { transform, dispose } = renderTransformer(Filter, {
      probability: 1.0,
      seed: 'test',
    })

    const events = [
      createNoteEvent({ pitch: 60 }),
      createNoteEvent({ pitch: 64 }),
      createNoteEvent({ pitch: 67 }),
    ]
    const result = transform(events)

    expect(result).toHaveLength(3)
    dispose()
  })

  it('probability 0.0 removes all events', () => {
    const { transform, dispose } = renderTransformer(Filter, {
      probability: 0.0,
      seed: 'test',
    })

    const events = [
      createNoteEvent({ pitch: 60 }),
      createNoteEvent({ pitch: 64 }),
      createNoteEvent({ pitch: 67 }),
    ]
    const result = transform(events)

    expect(result).toHaveLength(0)
    dispose()
  })

  it('probability produces deterministic results with same seed', () => {
    const events = Array.from({ length: 20 }, (_, i) =>
      createNoteEvent({ pitch: 48 + i })
    )

    const run = () => {
      const { transform, dispose } = renderTransformer(Filter, {
        probability: 0.5,
        seed: 'deterministic',
      })
      const result = transform(events)
      dispose()
      return result.map((e) => e.pitch)
    }

    expect(run()).toEqual(run())
  })

  it('probability produces different results with different seeds', () => {
    const events = Array.from({ length: 20 }, (_, i) =>
      createNoteEvent({ pitch: 48 + i })
    )

    const run = (seed: string) => {
      const { transform, dispose } = renderTransformer(Filter, {
        probability: 0.5,
        seed,
      })
      const result = transform(events)
      dispose()
      return result.map((e) => e.pitch)
    }

    const a = run('seed-a')
    const b = run('seed-b')
    expect(a).not.toEqual(b)
  })

  it('passes through all events when no filters specified', () => {
    const { transform, dispose } = renderTransformer(Filter, {})

    const events = [
      createNoteEvent({ pitch: 60, velocity: 0.5 }),
      createNoteEvent({ pitch: 120, velocity: 0.9 }),
    ]
    const result = transform(events)

    expect(result).toHaveLength(2)
    dispose()
  })

  it('does not mutate original event objects', () => {
    const { transform, dispose } = renderTransformer(Filter, {
      pitchRange: { min: 48, max: 72 },
    })

    const original = createNoteEvent({ pitch: 60 })
    const result = transform([original])

    expect(result[0]).toBe(original) // filter returns same reference
    dispose()
  })

  it('registers with priority 350', () => {
    const { priority, dispose } = renderTransformer(Filter, {})

    expect(priority).toBe(350)
    dispose()
  })
})
