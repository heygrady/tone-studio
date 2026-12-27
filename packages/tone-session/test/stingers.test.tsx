import { renderChannels } from '@heygrady/solid-tone/components'
import { createSignal, flush } from 'solid-js'
import { describe, expect, it } from 'vite-plus/test'
import { peak } from '../../../test/levels.ts'
import {
  createStingerCooldown,
  parseKeyScale,
  STINGER_COOLDOWN_MS,
  STINGER_KINDS,
  type StingerHandle,
  type StingerKind,
  stingerNotes,
  StingerPlayer,
} from '../src/stingers/index.js'

describe('stingers', () => {
  it('parses keys across roots, accidentals, and modes with A minor fallback', () => {
    expect(parseKeyScale('A minor')).toEqual({
      root: 9,
      intervals: [0, 2, 3, 5, 7, 8, 10],
    })
    expect(parseKeyScale('C major')).toEqual({
      root: 0,
      intervals: [0, 2, 4, 5, 7, 9, 11],
    })
    expect(parseKeyScale('F# lydian')).toEqual({
      root: 6,
      intervals: [0, 2, 4, 6, 7, 9, 11],
    })
    expect(parseKeyScale('Bb dorian')).toEqual({
      root: 10,
      intervals: [0, 2, 3, 5, 7, 9, 10],
    })
    expect(parseKeyScale('not-a-key')).toEqual({
      root: 9,
      intervals: [0, 2, 3, 5, 7, 8, 10],
    })
  })

  it('locks every stinger note to the active key scale', () => {
    const keys = ['A minor', 'C major', 'D dorian', 'F# lydian', 'Eb phrygian']
    for (const key of keys) {
      const { root, intervals } = parseKeyScale(key)
      const allowed = new Set(intervals.map((semi) => (root + semi) % 12))
      for (const kind of STINGER_KINDS) {
        const notes = stingerNotes(kind, key)
        expect(notes.length).toBeGreaterThanOrEqual(2)
        for (const note of notes) {
          expect(allowed.has(note.midi % 12)).toBe(true)
          expect(note.midi).toBeGreaterThanOrEqual(24)
          expect(note.midi).toBeLessThanOrEqual(108)
        }
      }
    }
  })

  it('enforces per-kind cooldowns and supports reset', () => {
    let clock = 1000
    const cooldown = createStingerCooldown(undefined, () => clock)

    expect(cooldown.canPlay('pickup')).toBe(true)
    expect(cooldown.canPlay('pickup')).toBe(false)
    // Different kind is independent.
    expect(cooldown.canPlay('victory')).toBe(true)

    clock += STINGER_COOLDOWN_MS.pickup + 1
    expect(cooldown.canPlay('pickup')).toBe(true)

    cooldown.reset()
    expect(cooldown.canPlay('victory')).toBe(true)
  })

  it('renders StingerPlayer and plays audible notes on trigger', async () => {
    const [trigger, setTrigger] = createSignal<
      { kind: StingerKind; id: number } | undefined
    >(undefined)
    let handle: StingerHandle | undefined

    const [left] = await renderChannels(
      1.2,
      () => (
        <StingerPlayer
          musicalKey="D dorian"
          trigger={trigger()}
          volume={-3}
          ref={(api) => {
            handle = api
          }}
        />
      ),
      {
        channels: 2,
        events: [
          [
            0.1,
            () => {
              setTrigger({ kind: 'levelUp', id: 1 })
              flush()
            },
          ],
        ],
      }
    )

    expect(handle).toBeDefined()
    expect(peak(left ?? new Float32Array(), 0.1, 1.0)).toBeGreaterThan(0.02)
  })
})
