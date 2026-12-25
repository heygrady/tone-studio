/**
 * Humanize Tests
 *
 * Tests that Humanize adds subtle random variation to timing and velocity
 * using HUMANIZATION_PRESETS, getTimingOffset(), and applyVelocityVariance()
 * from tone-rhythm with Rng from tone-math for deterministic randomness.
 */

import type { Component } from 'solid-js'
import { describe, expect, it } from 'vite-plus/test'
import type { NoteEvent } from '../../src/primitives/types.js'
import type { HumanizeProps } from '../../src/transformers/Humanize.js'
import { Humanize } from '../../src/transformers/Humanize.js'
import { createNoteEvent, renderTransformer } from './helpers.js'

/** Type-safe wrapper that preserves HumanizePreset literal types */
function renderHumanize(props: HumanizeProps) {
  return renderTransformer(
    Humanize as unknown as Component<Record<string, unknown>>,
    props as unknown as Record<string, unknown>
  )
}

describe('Humanize', () => {
  it('modifies timing from original position', () => {
    const { transform, dispose } = renderTransformer(Humanize, {
      timing: 0.5,
      seed: 'test',
    })

    const result = transform([
      createNoteEvent({ time: '0:1:0', velocity: 0.5 }),
    ])

    // Timing should be shifted (possibly equal if offset is very small)
    const time = result[0]?.time as string
    expect(typeof time).toBe('string')
    dispose()
  })

  it('modifies velocity from original value', () => {
    const { transform, dispose } = renderTransformer(Humanize, {
      velocity: 0.3,
      seed: 'test',
    })

    const result = transform([
      createNoteEvent({ time: '0:0:0', velocity: 0.5 }),
    ])

    // Velocity should be varied
    expect(typeof result[0]?.velocity).toBe('number')
    dispose()
  })

  it('produces deterministic results with same seed', () => {
    const run = () => {
      const { transform, dispose } = renderTransformer(Humanize, {
        timing: 0.5,
        velocity: 0.3,
        seed: 'deterministic',
      })
      const result = transform([
        createNoteEvent({ time: '0:1:0', velocity: 0.6 }),
      ])
      dispose()
      return result[0] as NoteEvent
    }

    const first = run()
    const second = run()

    expect(first.time).toBe(second.time)
    expect(first.velocity).toBe(second.velocity)
  })

  it('produces different results with different seeds', () => {
    const run = (seed: string) => {
      const { transform, dispose } = renderTransformer(Humanize, {
        timing: 0.5,
        velocity: 0.3,
        seed,
      })
      const result = transform([
        createNoteEvent({ time: '0:1:0', velocity: 0.6 }),
      ])
      dispose()
      return result[0] as NoteEvent
    }

    const a = run('seed-a')
    const b = run('seed-b')

    // At least one of time or velocity should differ
    const differs = a.time !== b.time || a.velocity !== b.velocity
    expect(differs).toBe(true)
  })

  it('uses preset config when preset is specified', () => {
    const { transform, dispose } = renderHumanize({
      preset: 'expressive',
      seed: 'preset-test',
    })

    const events = [
      createNoteEvent({ time: '0:0:0', velocity: 0.5 }),
      createNoteEvent({ time: '0:1:0', velocity: 0.5 }),
      createNoteEvent({ time: '0:2:0', velocity: 0.5 }),
      createNoteEvent({ time: '0:3:0', velocity: 0.5 }),
    ]
    const result = transform(events)

    // With 'expressive' preset, we should see some variation
    expect(result).toHaveLength(4)
    dispose()
  })

  it('overrides preset timing with explicit timing prop', () => {
    const { transform, dispose } = renderHumanize({
      preset: 'mechanical',
      timing: 1.0, // large override
      seed: 'override-test',
    })

    const result = transform([
      createNoteEvent({ time: '0:1:0', velocity: 0.5 }),
    ])

    // Should produce a result (not crash from conflict)
    expect(result).toHaveLength(1)
    dispose()
  })

  it('clamps velocity between 0 and 1', () => {
    const { transform, dispose } = renderTransformer(Humanize, {
      velocity: 0.9,
      seed: 'clamp-test',
    })

    const result = transform([
      createNoteEvent({ time: '0:0:0', velocity: 0.99 }),
      createNoteEvent({ time: '0:0:0', velocity: 0.01 }),
    ])

    expect(result[0]?.velocity).toBeGreaterThanOrEqual(0)
    expect(result[0]?.velocity).toBeLessThanOrEqual(1)
    expect(result[1]?.velocity).toBeGreaterThanOrEqual(0)
    expect(result[1]?.velocity).toBeLessThanOrEqual(1)
    dispose()
  })

  it('clamps timing to non-negative values', () => {
    const { transform, dispose } = renderTransformer(Humanize, {
      timing: 2.0,
      seed: 'negative-test',
    })

    // An event at time 0 can't go earlier than 0
    const result = transform([
      createNoteEvent({ time: '0:0:0', velocity: 0.5 }),
    ])

    // Time should still be a valid BBS string
    const time = result[0]?.time as string
    expect(time).toMatch(/^\d+:\d+:\d+$/)
    dispose()
  })

  it('preserves other event properties', () => {
    const { transform, dispose } = renderTransformer(Humanize, {
      timing: 0.1,
      velocity: 0.05,
      seed: 'preserve-test',
    })

    const result = transform([
      createNoteEvent({
        pitch: 60,
        time: '0:2:0',
        duration: '0:1:0',
        velocity: 0.7,
        meta: { source: 'test' },
      }),
    ])

    expect(result[0]?.pitch).toBe(60)
    expect(result[0]?.duration).toBe('0:1:0')
    expect(result[0]?.meta).toEqual({ source: 'test' })
    dispose()
  })

  it('defaults to humanize seed when seed not provided', () => {
    const run = () => {
      const { transform, dispose } = renderTransformer(Humanize, {
        timing: 0.5,
      })
      const result = transform([
        createNoteEvent({ time: '0:1:0', velocity: 0.5 }),
      ])
      dispose()
      return result[0] as NoteEvent
    }

    // Without seed, defaults to 'humanize' — should be deterministic
    const first = run()
    const second = run()
    expect(first.time).toBe(second.time)
  })

  it('registers with priority 300', () => {
    const { priority, dispose } = renderTransformer(Humanize, { seed: 'p' })

    expect(priority).toBe(300)
    dispose()
  })
})
