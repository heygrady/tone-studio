import { DRUM_NOTES } from '@heygrady/tone-midi'
import { describe, expect, it } from 'vite-plus/test'
import {
  assembleSong,
  compose,
  FORMS,
  RANGES,
  readItems,
  showSheet,
  writeItem,
} from '../src/index.js'
import * as outrun from '../src/outrun.js'

describe('round 2 section moments, synthwave 13-role forms, and text format round-trip', () => {
  it('round-trips moment, harmonicPush, preDropRoll, keyShift, and modeShift losslessly', () => {
    const base = assembleSong(
      outrun.library,
      { style: 'nightdrive', form: 'halftime-bridge', key: 'A minor' },
      'roundtrip-moments-full'
    )
    const sheet = {
      ...base,
      sections: base.sections.map((sec) => {
        if (sec.name === 'verse') {
          return { ...sec, preDropRoll: true, harmonicPush: true }
        }
        return sec
      }),
    }

    const text = writeItem(sheet)
    expect(text).toContain('moment: bass-solo')
    expect(text).toContain('moment: final-chorus-lift')
    expect(text).toContain('preDropRoll: true')
    expect(text).toContain('harmonicPush: true')
    expect(text).toContain('keyShift: 3')
    expect(text).toContain('modeShift: major')

    const parsed = readItems(text, outrun.library)
    expect(parsed.problems).toEqual([])
    const reloaded = parsed.items[0]
    expect(reloaded?.kind).toBe('sheet')
    if (reloaded?.kind === 'sheet') {
      const verse = reloaded.sections.find((s) => s.name === 'verse')
      const bridge = reloaded.sections.find((s) => s.name === 'bridge')
      const peak = reloaded.sections.find((s) => s.name === 'peak')
      expect(verse?.preDropRoll).toBe(true)
      expect(verse?.harmonicPush).toBe(true)
      expect(bridge?.moment).toBe('bass-solo')
      expect(bridge?.keyShift).toBe(3)
      expect(bridge?.modeShift).toBe('major')
      expect(peak?.moment).toBe('final-chorus-lift')
    }

    // showSheet renders modulated sections cleanly without throwing.
    const summary = showSheet(sheet, outrun.library)
    expect(summary).toContain('bridge')
  })

  it('executes stop-time silence on beats 3-4 (steps 8..15) and lifts final-chorus-lift register, velocity, and open-hat drive', () => {
    const sheet = assembleSong(
      outrun.library,
      { style: 'outrun', form: 'pre-chorus-drop' },
      'moments-exec'
    )
    // pre-chorus is bars 24..27; final bar is 27.
    const stopClips = compose(
      sheet,
      outrun.library,
      sheet.seed,
      { from: 27, to: 28 },
      { effects: true }
    )
    for (const part of ['drums', 'bass', 'chords', 'arp'] as const) {
      const notes = stopClips.find((c) => c.part === part)?.notes ?? []
      for (const note of notes) {
        expect(note.step).toBeLessThan(8)
        expect(note.step + note.length).toBeLessThanOrEqual(8)
      }
    }

    // chorus-b (final-chorus-lift) starts at bar 48; effects lifts lead octave/velocity,
    // chords velocity, and adds energetic offbeat open-hat drive.
    const plain = compose(sheet, outrun.library, sheet.seed, {
      from: 48,
      to: 52,
    })
    const lifted = compose(
      sheet,
      outrun.library,
      sheet.seed,
      { from: 48, to: 52 },
      { effects: true }
    )
    const avg = (notes: readonly { loudness: number }[]) =>
      notes.reduce((sum, n) => sum + n.loudness, 0) / Math.max(1, notes.length)
    const avgNote = (notes: readonly { note: number }[]) =>
      notes.reduce((sum, n) => sum + n.note, 0) / Math.max(1, notes.length)

    const plainLead = plain.find((c) => c.part === 'lead')?.notes ?? []
    const liftedLead = lifted.find((c) => c.part === 'lead')?.notes ?? []
    expect(avg(liftedLead)).toBeGreaterThan(avg(plainLead))
    expect(avgNote(liftedLead)).toBeGreaterThanOrEqual(avgNote(plainLead))
    for (const n of liftedLead) {
      expect(n.note).toBeLessThanOrEqual(RANGES.lead.high)
    }

    const plainChords = plain.find((c) => c.part === 'chords')?.notes ?? []
    const liftedChords = lifted.find((c) => c.part === 'chords')?.notes ?? []
    expect(avg(liftedChords)).toBeGreaterThan(avg(plainChords))

    const liftedDrums = lifted.find((c) => c.part === 'drums')?.notes ?? []
    const openHats = liftedDrums.filter((n) => n.note === DRUM_NOTES.open)
    expect(openHats.length).toBeGreaterThanOrEqual(16)
  })

  it('uses 13-role architecture across Synthwave forms (pre-chorus, modulating bridge, solo, overture, reprise, coda)', () => {
    expect(
      FORMS['pre-chorus-drop'].sections.some((s) => s.role === 'pre-chorus')
    ).toBe(true)
    expect(
      FORMS['halftime-bridge'].sections.some(
        (s) =>
          s.role === 'bridge' && s.keyShift === 3 && s.modeShift === 'major'
      )
    ).toBe(true)
    expect(
      FORMS['halftime-bridge'].sections.some((s) => s.role === 'reprise')
    ).toBe(true)
    expect(
      FORMS['driving-opener'].sections.some((s) => s.role === 'solo')
    ).toBe(true)
    expect(
      FORMS['ambient-drift'].sections.some((s) => s.role === 'overture')
    ).toBe(true)
    expect(FORMS['ambient-drift'].sections.some((s) => s.role === 'coda')).toBe(
      true
    )
    expect(
      FORMS['cinematic-build'].sections.some((s) => s.role === 'overture')
    ).toBe(true)
    expect(
      FORMS['cinematic-build'].sections.some((s) => s.role === 'reprise')
    ).toBe(true)
    expect(
      FORMS['cinematic-build'].sections.some((s) => s.role === 'coda')
    ).toBe(true)
    expect(
      FORMS['minimal-hypnotic'].sections.some((s) => s.role === 'vamp')
    ).toBe(true)
  })
})
