import { describe, expect, it } from 'vite-plus/test'
import {
  addBassApproachNote,
  assembleSong,
  FORMS,
  RANGES,
  startSong,
} from '../src/index.js'
import * as outrun from '../src/outrun.js'

describe('bass composition upgrades', () => {
  it('uses distinct verse and chorus bass tiers in forms and assembleSong', () => {
    const form = FORMS['pre-chorus-drop']
    expect(form.sections.find((s) => s.name === 'verse')?.bass).toBe('verse')
    expect(form.sections.find((s) => s.name === 'chorus-a')?.bass).toBe(
      'chorus'
    )

    const sheet = assembleSong(
      outrun.library,
      { style: 'outrun', form: 'pre-chorus-drop' },
      'bass-tiers-1'
    )
    const verseBass = sheet.sections.find((s) => s.name === 'verse')?.layers
      .bass?.patterns
    const chorusBass = sheet.sections.find((s) => s.name === 'chorus-a')?.layers
      .bass?.patterns
    expect(verseBass?.length).toBeGreaterThan(0)
    expect(chorusBass?.length).toBeGreaterThan(0)
    expect(chorusBass).not.toEqual(verseBass)
  })

  it('emits bass legato slides and staccato/accent articulations under startSong', () => {
    const sheet = assembleSong(
      outrun.library,
      { style: 'outrun', form: 'pre-chorus-drop' },
      'bass-artic-1'
    )
    const song = startSong([sheet], outrun.library, 'bass-artic-1', {
      effects: true,
    })
    const clips = song.compose({ from: 0, to: 48 })
    const bass = clips.find((c) => c.part === 'bass')
    expect(bass?.notes.length).toBeGreaterThan(0)

    const hasLegato = (bass?.notes ?? []).some((n) => n.legato === true)
    const hasArticulation = (bass?.notes ?? []).some(
      (n) => n.articulation === 'accent' || n.articulation === 'staccato'
    )
    expect(hasLegato).toBe(true)
    expect(hasArticulation).toBe(true)
  })

  it('inserts a range-safe 5th approach pickup at step 14 before chord-root changes', () => {
    const base = [{ step: 0, length: 16, note: 33, loudness: 100 }]
    const withApproach = addBassApproachNote(base, 0, 9, 5) // A -> F (5th of F = C)
    expect(withApproach).toHaveLength(2)
    expect(withApproach[0]?.length).toBe(14)
    const pickup = withApproach[1]
    expect(pickup?.step).toBe(14)
    expect(pickup?.length).toBe(2)
    expect(pickup?.legato).toBe(true)
    expect(pickup?.note).toBeGreaterThanOrEqual(RANGES.bass.low)
    expect(pickup?.note).toBeLessThanOrEqual(RANGES.bass.high)
    expect((pickup?.note ?? 0) % 12).toBe(0) // C

    // No approach note inserted when root stays the same.
    const unchanged = addBassApproachNote(base, 0, 9, 9)
    expect(unchanged).toEqual(base)
  })
})
