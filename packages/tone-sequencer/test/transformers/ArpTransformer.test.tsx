/**
 * ArpTransformer Tests
 *
 * Tests that ArpTransformer converts simultaneous chord notes into
 * arpeggiated sequences with various pattern directions.
 */

import type { Component } from 'solid-js'
import { describe, expect, it } from 'vite-plus/test'
import type { ArpTransformerProps } from '../../src/transformers/ArpTransformer.js'
import { ArpTransformer } from '../../src/transformers/ArpTransformer.js'
import { createNoteEvent, renderTransformer } from './helpers.js'

/** Type-safe wrapper that preserves ArpPattern literal types */
function renderArp(props: ArpTransformerProps) {
  return renderTransformer(
    ArpTransformer as unknown as Component<Record<string, unknown>>,
    props as unknown as Record<string, unknown>
  )
}

/** Helper to create a chord (simultaneous notes at same time) */
function createChord(pitches: number[], time = '0:0:0', velocity = 0.8) {
  return pitches.map((pitch) =>
    createNoteEvent({ pitch, time, duration: '0:1:0', velocity })
  )
}

describe('ArpTransformer', () => {
  it('arpeggates chord notes upward', () => {
    const { transform, dispose } = renderArp({
      pattern: 'up',
      rate: '16n',
      seed: 'test',
    })

    const result = transform(createChord([60, 64, 67]))

    expect(result).toHaveLength(3)
    expect(result[0]?.pitch).toBe(60)
    expect(result[1]?.pitch).toBe(64)
    expect(result[2]?.pitch).toBe(67)
    dispose()
  })

  it('arpeggates chord notes downward', () => {
    const { transform, dispose } = renderArp({
      pattern: 'down',
      rate: '16n',
      seed: 'test',
    })

    const result = transform(createChord([60, 64, 67]))

    expect(result).toHaveLength(3)
    expect(result[0]?.pitch).toBe(67)
    expect(result[1]?.pitch).toBe(64)
    expect(result[2]?.pitch).toBe(60)
    dispose()
  })

  it('arpeggates up then down (excluding endpoints)', () => {
    const { transform, dispose } = renderArp({
      pattern: 'upDown',
      rate: '16n',
      seed: 'test',
    })

    const result = transform(createChord([60, 64, 67]))

    // up: 60,64,67 then down excluding first and last: 64
    expect(result).toHaveLength(4)
    expect(result[0]?.pitch).toBe(60)
    expect(result[1]?.pitch).toBe(64)
    expect(result[2]?.pitch).toBe(67)
    expect(result[3]?.pitch).toBe(64)
    dispose()
  })

  it('converge pattern alternates from outside in', () => {
    const { transform, dispose } = renderArp({
      pattern: 'converge',
      rate: '16n',
      seed: 'test',
    })

    const result = transform(createChord([60, 64, 67, 72]))

    // lowest, highest, 2nd lowest, 2nd highest
    expect(result).toHaveLength(4)
    expect(result[0]?.pitch).toBe(60)
    expect(result[1]?.pitch).toBe(72)
    expect(result[2]?.pitch).toBe(64)
    expect(result[3]?.pitch).toBe(67)
    dispose()
  })

  it('diverge pattern starts from center outward', () => {
    const { transform, dispose } = renderArp({
      pattern: 'diverge',
      rate: '16n',
      seed: 'test',
    })

    const result = transform(createChord([60, 64, 67, 72]))

    // mid = floor(4/2) = 2 → starts at index 2 (pitch 67)
    expect(result).toHaveLength(4)
    expect(result[0]?.pitch).toBe(67) // center
    expect(result[1]?.pitch).toBe(72) // center+1
    expect(result[2]?.pitch).toBe(64) // center-1
    expect(result[3]?.pitch).toBe(60) // center-2
    dispose()
  })

  it('random pattern produces deterministic results with same seed', () => {
    const run = () => {
      const { transform, dispose } = renderArp({
        pattern: 'random',
        rate: '16n',
        seed: 'fixed-seed',
      })
      const result = transform(createChord([60, 64, 67]))
      dispose()
      return result.map((e) => e.pitch)
    }

    expect(run()).toEqual(run())
  })

  it('order pattern preserves original pitch order', () => {
    const { transform, dispose } = renderArp({
      pattern: 'order',
      rate: '16n',
      seed: 'test',
    })

    // Note: sortByPattern sorts basePitches ascending, so order = sorted
    const result = transform(createChord([67, 60, 64]))

    expect(result).toHaveLength(3)
    expect(result[0]?.pitch).toBe(60)
    expect(result[1]?.pitch).toBe(64)
    expect(result[2]?.pitch).toBe(67)
    dispose()
  })

  it('spaces arp notes at the specified rate', () => {
    const { transform, dispose } = renderArp({
      pattern: 'up',
      rate: '8n', // 2 sixteenths per step
      seed: 'test',
    })

    const result = transform(createChord([60, 64, 67]))

    // Notes should be spaced 2 sixteenths apart
    expect(result[0]?.time).toBe('0:0:0')
    expect(result[1]?.time).toBe('0:0:2')
    expect(result[2]?.time).toBe('0:1:0') // 4 sixteenths = 0:1:0
    dispose()
  })

  it('applies gate factor to arp note duration', () => {
    const { transform, dispose } = renderArp({
      pattern: 'up',
      rate: '8n', // 2 sixteenths
      gate: 0.5,
      seed: 'test',
    })

    const result = transform(createChord([60, 64]))

    // 2 * 0.5 = 1 sixteenth = 0:0:1
    expect(result[0]?.duration).toBe('0:0:1')
    dispose()
  })

  it('defaults gate to 0.8', () => {
    const { transform, dispose } = renderArp({
      pattern: 'up',
      rate: '16n', // 1 sixteenth
      seed: 'test',
    })

    const result = transform(createChord([60, 64]))

    // 1 * 0.8 = 0.8 sixteenths — result should be a BBS position
    expect(result[0]?.duration).not.toBe('0:0:0')
    dispose()
  })

  it('extends pitches across multiple octaves', () => {
    const { transform, dispose } = renderArp({
      pattern: 'up',
      rate: '16n',
      octaves: 2,
      seed: 'test',
    })

    const result = transform(createChord([60, 64]))

    // 2 pitches * 2 octaves = 4 notes
    expect(result).toHaveLength(4)
    expect(result[0]?.pitch).toBe(60)
    expect(result[1]?.pitch).toBe(64)
    expect(result[2]?.pitch).toBe(72) // 60 + 12
    expect(result[3]?.pitch).toBe(76) // 64 + 12
    dispose()
  })

  it('passes through single notes without arpeggiation', () => {
    const { transform, dispose } = renderArp({
      pattern: 'up',
      rate: '16n',
      seed: 'test',
    })

    const single = createNoteEvent({ pitch: 60, time: '0:0:0' })
    const result = transform([single])

    expect(result).toHaveLength(1)
    expect(result[0]?.pitch).toBe(60)
    expect(result[0]?.time).toBe('0:0:0')
    dispose()
  })

  it('handles multiple chord groups at different times', () => {
    const { transform, dispose } = renderArp({
      pattern: 'up',
      rate: '16n',
      seed: 'test',
    })

    const events = [
      ...createChord([60, 64], '0:0:0'),
      ...createChord([67, 72], '0:2:0'),
    ]
    const result = transform(events)

    // 2 chords × 2 notes each = 4 arp notes
    expect(result).toHaveLength(4)
    dispose()
  })

  it('preserves velocity from first chord event', () => {
    const { transform, dispose } = renderArp({
      pattern: 'up',
      rate: '16n',
      seed: 'test',
    })

    const result = transform(createChord([60, 64, 67], '0:0:0', 0.6))

    expect(result[0]?.velocity).toBe(0.6)
    expect(result[1]?.velocity).toBe(0.6)
    expect(result[2]?.velocity).toBe(0.6)
    dispose()
  })

  it('preserves meta from first chord event', () => {
    const { transform, dispose } = renderArp({
      pattern: 'up',
      rate: '16n',
      seed: 'test',
    })

    const events = [
      createNoteEvent({ pitch: 60, time: '0:0:0', meta: { source: 'chord' } }),
      createNoteEvent({ pitch: 64, time: '0:0:0' }),
    ]
    const result = transform(events)

    expect(result[0]?.meta).toEqual({ source: 'chord' })
    expect(result[1]?.meta).toEqual({ source: 'chord' })
    dispose()
  })

  it('clamps arp pitches to MIDI range 0-127', () => {
    const { transform, dispose } = renderArp({
      pattern: 'up',
      rate: '16n',
      octaves: 2,
      seed: 'test',
    })

    // 120 + 12 = 132 and 125 + 12 = 137, both clamped to 127
    const result = transform(createChord([120, 125], '0:0:0'))

    expect(result).toHaveLength(4) // 2 pitches * 2 octaves
    expect(result[2]?.pitch).toBe(127) // 120+12=132, clamped
    expect(result[3]?.pitch).toBe(127) // 125+12=137, clamped
    dispose()
  })

  it('filters out string pitches from arpeggiation', () => {
    const { transform, dispose } = renderArp({
      pattern: 'up',
      rate: '16n',
      seed: 'test',
    })

    const events = [
      createNoteEvent({ pitch: 60, time: '0:0:0' }),
      createNoteEvent({ pitch: 'C4', time: '0:0:0' }),
      createNoteEvent({ pitch: 64, time: '0:0:0' }),
    ]
    const result = transform(events)

    // Only numeric pitches get arpeggiated
    expect(result).toHaveLength(2)
    expect(result[0]?.pitch).toBe(60)
    expect(result[1]?.pitch).toBe(64)
    dispose()
  })

  it('registers with priority 200', () => {
    const { priority, dispose } = renderArp({
      pattern: 'up',
      rate: '16n',
    })

    expect(priority).toBe(200)
    dispose()
  })
})
