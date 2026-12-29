import { describe, expect, it } from 'vite-plus/test'
import { keyOf } from '../src/harmony/key.js'
import { layChords } from '../src/harmony/layChords.js'
import { voiceChords } from '../src/harmony/voiceChords.js'
import * as outrun from '../src/outrun.js'
import type { Section } from '../src/types.js'

const TONIC_FOR_MODE: Readonly<Record<string, string>> = {
  minor: 'A',
  major: 'C',
  dorian: 'D',
  lydian: 'F',
}

function makeSection(
  harmony: string,
  bars: number,
  harmonicPush = false
): Section {
  return {
    name: 'test',
    bars,
    harmony,
    ...(harmonicPush ? { harmonicPush: true } : {}),
    layers: {},
    moods: {
      energy: 0.7,
      density: 0.7,
      tension: 0.4,
      brightness: 0.6,
      space: 0.5,
      variation: 0.2,
    },
  }
}

describe('harmonic rhythm progressions and chord push', () => {
  it('voices all 62 packed progressions cleanly across all 4 modes', () => {
    const progressions = Object.values(outrun.library.progressions)
    expect(progressions).toHaveLength(62)

    for (const progression of progressions) {
      const tonic = TONIC_FOR_MODE[progression.mode] ?? 'C'
      const key = keyOf({ key: `${tonic} ${progression.mode}` })
      const section = makeSection(progression.name, progression.harmony.length)
      const spans = layChords(section, key, outrun.library)
      expect(spans.length).toBeGreaterThan(0)
      expect(spans[0]?.from).toBe(0)
      expect(spans.at(-1)?.to).toBe(progression.harmony.length * 16)

      const voiced = voiceChords(spans.map((s) => s.chord))
      expect(voiced).toHaveLength(spans.length)
      for (const notes of voiced) {
        expect(notes.length).toBeGreaterThanOrEqual(3)
      }
    }
  })

  it('produces exact sub-bar step lengths for 6+2, 1-1-1/2-1/2, and 3+1 patterns', () => {
    const minorKey = keyOf({ key: 'A minor' })

    const hold = layChords(
      makeSection('hr-hold-min-1', 4),
      minorKey,
      outrun.library
    )
    expect(hold.map((s) => s.to - s.from)).toEqual([24, 8, 16, 16])

    const accel = layChords(
      makeSection('hr-accel-min-1', 4),
      minorKey,
      outrun.library
    )
    expect(accel.map((s) => s.to - s.from)).toEqual([16, 16, 8, 8, 8, 8])

    const pick = layChords(
      makeSection('hr-pick-min-1', 4),
      minorKey,
      outrun.library
    )
    expect(pick.map((s) => s.to - s.from)).toEqual([16, 16, 16, 12, 4])
  })

  it('anticipates bar-2 and bar-4 downbeats by 2 steps when harmonicPush is true', () => {
    const minorKey = keyOf({ key: 'A minor' })
    const straight = layChords(
      makeSection('night-1', 8),
      minorKey,
      outrun.library
    )
    const pushed = layChords(
      makeSection('night-1', 8, true),
      minorKey,
      outrun.library
    )

    expect(straight.map((s) => s.from)).toEqual([
      0, 16, 32, 48, 64, 80, 96, 112,
    ])
    expect(pushed.map((s) => s.from)).toEqual([0, 14, 32, 46, 64, 78, 96, 110])

    // Spans remain strictly contiguous with zero gaps or overlaps.
    for (let i = 1; i < pushed.length; i++) {
      expect(pushed[i]?.from).toBe(pushed[i - 1]?.to)
      expect((pushed[i]?.to ?? 0) - (pushed[i]?.from ?? 0)).toBeGreaterThan(0)
    }
    expect(pushed.at(-1)?.to).toBe(128)
  })
})
