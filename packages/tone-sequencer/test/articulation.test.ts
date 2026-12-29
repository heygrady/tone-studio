import type { Midi } from '@heygrady/tone-midi'
import { describe, expect, it } from 'vite-plus/test'
import type { ClockControl, ClockListener, Step } from '../src/createClock.js'
import { createSequencer } from '../src/createSequencer.js'

function createFakeClock() {
  let listener: ClockListener | undefined
  const clock: ClockControl = {
    start() {},
    stop() {},
    seek() {},
    position: () => 0,
    listen(next) {
      listener = next
      return () => {
        listener = undefined
      }
    },
  }
  const tick = (index: number, length = 0.125) => {
    const step: Step = {
      index,
      at: index * length,
      length,
      late: false,
    }
    listener?.onStep?.(step)
  }
  return { clock, tick }
}

describe('lead articulation & fingered legato in createSequencer', () => {
  it('emits next note ON before previous legato note OFF on different pitches', () => {
    const events: Midi[] = []
    const { clock, tick } = createFakeClock()
    const seq = createSequencer({ play: (midi) => events.push(midi) }, clock)

    seq.load(
      [
        {
          part: 'lead',
          bars: 1,
          notes: [
            { step: 0, length: 2, note: 60, loudness: 0.75, legato: true },
            { step: 2, length: 2, note: 64, loudness: 0.8 },
          ],
        },
      ],
      { loop: false, from: 0 }
    )

    for (let i = 0; i < 6; i++) tick(i)
    seq.dispose()

    const firstOn = events.find((e) => e.kind === 'on' && e.note === 60)
    expect(firstOn?.kind === 'on' && firstOn.legato).toBe(true)

    const secondOnIdx = events.findIndex(
      (e) => e.kind === 'on' && e.note === 64
    )
    const firstOffIdx = events.findIndex(
      (e) => e.kind === 'off' && e.note === 60
    )
    expect(secondOnIdx).toBeGreaterThan(-1)
    expect(firstOffIdx).toBeGreaterThan(secondOnIdx)
  })

  it('shapes gate length and loudness for staccato, tenuto, and accent', () => {
    const events: Midi[] = []
    const { clock, tick } = createFakeClock()
    const seq = createSequencer({ play: (midi) => events.push(midi) }, clock)

    seq.load(
      [
        {
          part: 'lead',
          bars: 1,
          notes: [
            {
              step: 0,
              length: 2,
              note: 60,
              loudness: 0.7,
              articulation: 'staccato',
            },
            {
              step: 4,
              length: 2,
              note: 62,
              loudness: 0.7,
              articulation: 'tenuto',
            },
            {
              step: 8,
              length: 2,
              note: 64,
              loudness: 0.7,
              articulation: 'accent',
            },
          ],
        },
      ],
      { loop: false, from: 0 }
    )

    for (let i = 0; i < 12; i++) tick(i, 0.1)
    seq.dispose()

    const staccOn = events.find((e) => e.kind === 'on' && e.note === 60)
    const staccOff = events.find((e) => e.kind === 'off' && e.note === 60)
    const tenOn = events.find((e) => e.kind === 'on' && e.note === 62)
    const tenOff = events.find((e) => e.kind === 'off' && e.note === 62)
    const accOn = events.find((e) => e.kind === 'on' && e.note === 64)

    expect((staccOff?.at ?? 0) - (staccOn?.at ?? 0)).toBeCloseTo(0.09, 2)
    expect((tenOff?.at ?? 0) - (tenOn?.at ?? 0)).toBeCloseTo(0.196, 2)
    expect(accOn?.kind === 'on' ? accOn.loudness : 0).toBeCloseTo(0.85, 2)
  })
})
