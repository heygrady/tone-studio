import { describe, expect, it } from 'vite-plus/test'
import { assembleSong, compose, FORMS, startSong } from '../src/index.js'
import * as outrun from '../src/outrun.js'

describe('chords composition upgrades', () => {
  it('uses distinct verse and chorus chord tiers in forms and assembleSong', () => {
    const form = FORMS['pre-chorus-drop']
    expect(form.sections.find((s) => s.name === 'verse')?.chords).toBe('verse')
    expect(form.sections.find((s) => s.name === 'chorus-a')?.chords).toBe(
      'chorus'
    )

    const sheet = assembleSong(
      outrun.library,
      { style: 'outrun', form: 'pre-chorus-drop' },
      'chord-tiers-1'
    )
    const verseChords = sheet.sections.find((s) => s.name === 'verse')?.layers
      .chords?.patterns
    const chorusChords = sheet.sections.find((s) => s.name === 'chorus-a')
      ?.layers.chords?.patterns
    expect(verseChords?.length).toBeGreaterThan(0)
    expect(chorusChords?.length).toBeGreaterThan(0)
    expect(chorusChords).not.toEqual(verseChords)
  })

  it('applies voice-weighted loudness under startSong effects while keeping default compose flat', () => {
    const sheet = assembleSong(
      outrun.library,
      { style: 'nightdrive', form: 'pre-chorus-drop' },
      'voice-weight-1'
    )

    const plainClips = compose(sheet, outrun.library, sheet.seed, {
      from: 0,
      to: 8,
    })
    const plainChords = plainClips.find((c) => c.part === 'chords')
    const firstPlainStep = plainChords?.notes[0]?.step
    const plainHit = (plainChords?.notes ?? []).filter(
      (n) => n.step === firstPlainStep
    )
    expect(plainHit.length).toBeGreaterThanOrEqual(3)
    expect(new Set(plainHit.map((n) => n.loudness)).size).toBe(1)

    const song = startSong([sheet], outrun.library, 'voice-weight-1', {
      effects: true,
    })
    const effClips = song.compose({ from: 0, to: 8 })
    const effChords = effClips.find((c) => c.part === 'chords')
    const firstEffStep = effChords?.notes[0]?.step
    const effHit = (effChords?.notes ?? [])
      .filter((n) => n.step === firstEffStep)
      .toSorted((a, b) => a.note - b.note)
    expect(effHit.length).toBeGreaterThanOrEqual(3)
    const top = effHit.at(-1)
    const inner = effHit[1]
    expect(top?.loudness ?? 0).toBeGreaterThan(inner?.loudness ?? 0)
  })
})
