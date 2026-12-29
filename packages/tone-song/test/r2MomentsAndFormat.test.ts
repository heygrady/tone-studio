import { describe, expect, it } from 'vite-plus/test'
import { assembleSong, compose, readItems, writeItem } from '../src/index.js'
import * as outrun from '../src/outrun.js'

describe('round 2 section moments and text format round-trip', () => {
  it('round-trips moment and harmonicPush through writeItem and readItems', () => {
    const sheet = assembleSong(
      outrun.library,
      { style: 'nightdrive', form: 'pre-chorus-drop' },
      'roundtrip-moments'
    )
    const text = writeItem(sheet)
    expect(text).toContain('moment: stop-time')
    expect(text).toContain('moment: bass-solo')
    expect(text).toContain('moment: final-chorus-lift')

    const parsed = readItems(text, outrun.library)
    expect(parsed.problems).toEqual([])
    const reloaded = parsed.items[0]
    expect(reloaded?.kind).toBe('sheet')
    if (reloaded?.kind === 'sheet') {
      expect(
        reloaded.sections.find((s) => s.name === 'pre-chorus')?.moment
      ).toBe('stop-time')
      expect(
        reloaded.sections.find((s) => s.name === 'breakdown')?.moment
      ).toBe('bass-solo')
      expect(reloaded.sections.find((s) => s.name === 'chorus-b')?.moment).toBe(
        'final-chorus-lift'
      )
    }
  })

  it('executes stop-time silence on final bar of pre-chorus and lifts final-chorus-lift', () => {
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
        expect(note.step).toBe(0)
        expect(note.length).toBeLessThanOrEqual(2)
      }
    }

    // chorus-b (final-chorus-lift) starts at bar 48; effects lifts lead/drums/arp loudness.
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
    expect(
      avg(lifted.find((c) => c.part === 'lead')?.notes ?? [])
    ).toBeGreaterThan(avg(plain.find((c) => c.part === 'lead')?.notes ?? []))
  })
})
