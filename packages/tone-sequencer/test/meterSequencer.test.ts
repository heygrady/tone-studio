import {
  type Clip,
  METER_3_4,
  METER_4_4,
  METER_5_4,
  METER_6_8,
  METER_7_8,
  type Midi,
} from '@heygrady/tone-midi'
import { describe, expect, it, vi } from 'vite-plus/test'
import { createClock, type Step } from '../src/createClock.js'
import { createSequencer } from '../src/createSequencer.js'

const tickListeners = new Set<() => void>()
let fakeNow = 0

vi.mock('tone', () => ({
  getContext: () => ({
    isOffline: true,
    lookAhead: 0.1,
    now: () => fakeNow,
    immediate: () => fakeNow,
    on: (_event: string, fn: () => void) => {
      tickListeners.add(fn)
    },
    off: (_event: string, fn: () => void) => {
      tickListeners.delete(fn)
    },
  }),
}))

const advanceTo = (sec: number) => {
  fakeNow = sec
  for (const fn of tickListeners) fn()
}

describe('meter-aware createClock and createSequencer', () => {
  it('computes exact step durations and bar boundaries for 4/4, 3/4, 6/8, 5/4, and 7/8', () => {
    const cases = [
      { meter: METER_4_4, expectedStepSec: 60 / 120 / 4, expectedBarSteps: 16 },
      { meter: METER_3_4, expectedStepSec: 60 / 120 / 4, expectedBarSteps: 12 },
      { meter: METER_6_8, expectedStepSec: 60 / 120 / 6, expectedBarSteps: 12 },
      { meter: METER_5_4, expectedStepSec: 60 / 120 / 4, expectedBarSteps: 20 },
      { meter: METER_7_8, expectedStepSec: 60 / 120 / 2, expectedBarSteps: 14 },
    ] as const

    for (const { meter, expectedStepSec, expectedBarSteps } of cases) {
      fakeNow = 0
      const barsSeen: number[] = []
      const steps: Step[] = []
      const clock = createClock({
        tempo: (bar) => {
          barsSeen.push(bar)
          return 120
        },
        ahead: 0.02,
        meter,
      })
      clock.listen({ onStep: (s) => steps.push(s) })
      clock.start(0)
      for (
        let t = 0;
        t <= expectedStepSec * (expectedBarSteps + 1);
        t += 0.01
      ) {
        advanceTo(t)
      }
      clock.stop()

      expect(steps[0]?.length).toBeCloseTo(expectedStepSec, 6)
      expect(barsSeen[0]).toBe(0)
      expect(barsSeen[expectedBarSteps - 1]).toBe(0)
      expect(barsSeen[expectedBarSteps]).toBe(1)
    }
  })

  it('loops non-4/4 clips on their meter bar length in createSequencer', () => {
    fakeNow = 0
    const clock = createClock({
      tempo: () => 120,
      ahead: 0.1,
      meter: METER_3_4,
    })
    const events: Midi[] = []
    const seq = createSequencer({ play: (m) => events.push(m) }, clock)
    const clip: Clip = {
      part: 'chords',
      bars: 1,
      meter: METER_3_4,
      notes: [{ step: 0, length: 2, note: 60, loudness: 100 }],
    }
    seq.load([clip], { loop: true, meter: METER_3_4 })
    clock.start(0)
    // 12 steps at 120 BPM in 3/4 = 1.5s per bar; advance 2 full bars.
    for (let t = 0; t <= 2.9; t += 0.05) advanceTo(t)
    seq.dispose()
    clock.stop()

    const noteOns = events.filter((e) => e.kind === 'on')
    expect(noteOns.length).toBeGreaterThanOrEqual(2)
    expect((noteOns[1]?.at ?? 0) - (noteOns[0]?.at ?? 0)).toBeCloseTo(1.5, 4)
  })
})
