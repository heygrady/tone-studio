import { describe, expect, it } from 'vite-plus/test'
import {
  assembleSong,
  compose,
  countBars,
  EFFECT_NOTES,
  startSong,
} from '../src/index.js'
import * as outrun from '../src/outrun.js'

describe('automated effects clips', () => {
  const sheet = assembleSong(
    outrun.library,
    { style: 'nightdrive', form: 'progressive' },
    'fx-1'
  )

  it('omits effects clips unless enabled', () => {
    const clips = compose(sheet, outrun.library, sheet.seed, {
      from: 0,
      to: countBars(sheet),
    })
    expect(clips.some((c) => c.part === 'effects')).toBe(false)
  })

  it('emits 2-bar risers before drops, impacts on drops, and swells before breakdowns', () => {
    const clips = compose(
      sheet,
      outrun.library,
      sheet.seed,
      { from: 0, to: countBars(sheet) },
      { effects: true }
    )
    const fx = clips.find((c) => c.part === 'effects')
    expect(fx).toBeDefined()
    const notes = fx?.notes ?? []
    expect(notes.some((n) => n.note === EFFECT_NOTES.riser)).toBe(true)
    expect(notes.some((n) => n.note === EFFECT_NOTES.impact)).toBe(true)
    expect(notes.some((n) => n.note === EFFECT_NOTES.swell)).toBe(true)

    // `cruise` starts at bar 16: riser at bar 14, impact at bar 16.
    expect(
      notes.some((n) => n.note === EFFECT_NOTES.riser && n.step === 14 * 16)
    ).toBe(true)
    expect(
      notes.some((n) => n.note === EFFECT_NOTES.impact && n.step === 16 * 16)
    ).toBe(true)
    // `breakdown` starts at bar 32: reverse swell at bar 31.
    expect(
      notes.some((n) => n.note === EFFECT_NOTES.swell && n.step === 31 * 16)
    ).toBe(true)
    // `peak` starts at bar 40: riser at bar 38, impact at bar 40.
    expect(
      notes.some((n) => n.note === EFFECT_NOTES.riser && n.step === 38 * 16)
    ).toBe(true)
    expect(
      notes.some((n) => n.note === EFFECT_NOTES.impact && n.step === 40 * 16)
    ).toBe(true)
  })

  it('works identically through startSong with effects enabled', () => {
    const song = startSong([sheet], outrun.library, sheet.seed, {
      effects: true,
    })
    const fx = song
      .compose({ from: 12, to: 20 })
      .find((c) => c.part === 'effects')
    expect(fx?.notes.map((n) => n.note)).toEqual([
      EFFECT_NOTES.riser,
      EFFECT_NOTES.impact,
    ])
  })
})
