import type { Midi } from '@heygrady/tone-midi'
import { describe, expect, it } from 'vite-plus/test'
import type { ClockControl, ClockListener } from '../src/createClock.js'
import { createSequencer } from '../src/createSequencer.js'

function fakeClock() {
  const listeners = new Set<ClockListener>()
  const control: ClockControl = {
    listen(listener) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    start() {},
    stop() {},
    seek() {},
    position: () => 0,
  }
  const step = (index: number, at: number, length = 0.125) => {
    for (const listener of listeners) {
      listener.onStep?.({ index, at, length, late: false })
    }
  }
  return { control, step }
}

describe('chordStrumMs micro-roll', () => {
  it('fires simultaneous chord tones together when chordStrumMs is 0', () => {
    const clock = fakeClock()
    const events: Midi[] = []
    const seq = createSequencer(
      { play: (midi) => events.push(midi) },
      clock.control
    )
    seq.load(
      [
        {
          part: 'chords',
          bars: 1,
          notes: [
            { step: 0, length: 4, note: 67, loudness: 90 },
            { step: 0, length: 4, note: 60, loudness: 90 },
            { step: 0, length: 4, note: 64, loudness: 90 },
          ],
        },
      ],
      { chordStrumMs: 0 }
    )
    clock.step(0, 1.0, 0.125)
    const ons = events.filter((e) => e.kind === 'on')
    expect(ons).toHaveLength(3)
    expect(ons.every((e) => e.at === 1.0)).toBe(true)
    seq.dispose()
  })

  it('spreads simultaneous chord tones low-to-high by chordStrumMs and caps at 24ms', () => {
    const clock = fakeClock()
    const events: Midi[] = []
    const seq = createSequencer(
      { play: (midi) => events.push(midi) },
      clock.control
    )
    seq.load(
      [
        {
          part: 'chords',
          bars: 1,
          notes: [
            { step: 0, length: 4, note: 72, loudness: 90 },
            { step: 0, length: 4, note: 60, loudness: 90 },
            { step: 0, length: 4, note: 67, loudness: 90 },
            { step: 0, length: 4, note: 64, loudness: 90 },
          ],
        },
      ],
      { chordStrumMs: 8 }
    )
    clock.step(0, 2.0, 0.125)
    const ons = events.filter((e) => e.kind === 'on')
    expect(ons.map((e) => e.note)).toEqual([60, 64, 67, 72])
    expect(ons[0]?.at).toBeCloseTo(2.0, 6)
    expect(ons[1]?.at).toBeCloseTo(2.008, 6)
    expect(ons[2]?.at).toBeCloseTo(2.016, 6)
    expect(ons[3]?.at).toBeCloseTo(2.024, 6)

    // Verify 24ms cap even with a large chordStrumMs
    events.length = 0
    seq.load(
      [
        {
          part: 'chords',
          bars: 1,
          notes: [
            { step: 0, length: 4, note: 60, loudness: 90 },
            { step: 0, length: 4, note: 64, loudness: 90 },
            { step: 0, length: 4, note: 67, loudness: 90 },
          ],
        },
      ],
      { chordStrumMs: 20 }
    )
    clock.step(0, 3.0, 0.125)
    const capped = events.filter((e) => e.kind === 'on')
    expect(capped[0]?.at).toBeCloseTo(3.0, 6)
    expect(capped[1]?.at).toBeCloseTo(3.02, 6)
    expect(capped[2]?.at).toBeCloseTo(3.024, 6)
    seq.dispose()
  })
})
