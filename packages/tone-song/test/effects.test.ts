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

  it('emits risers and impacts on dynamic startSong.transitionTo boundaries', () => {
    const next = assembleSong(
      outrun.library,
      { style: 'grid', form: 'progressive' },
      'fx-next'
    )
    const song = startSong([sheet], outrun.library, sheet.seed, {
      effects: true,
    })
    song.compose({ from: 0, to: 4 })
    const switchBar = song.transitionTo(next)
    expect(switchBar).toBe(8)

    const fx = song
      .compose({ from: 4, to: 10 })
      .find((c) => c.part === 'effects')
    const notes = fx?.notes ?? []
    // Riser starts 2 bars before switchBar (bar 6 -> step 2 * 16 relative to from: 4)
    expect(
      notes.some((n) => n.note === EFFECT_NOTES.riser && n.step === 2 * 16)
    ).toBe(true)
    // Impact hits right on switchBar (bar 8 -> step 4 * 16 relative to from: 4)
    expect(
      notes.some((n) => n.note === EFFECT_NOTES.impact && n.step === 4 * 16)
    ).toBe(true)
  })

  it('drives effects from Section.role and energy-delta fallback on custom section names', () => {
    const first = sheet.sections[0]
    const second = sheet.sections[1]
    if (!first || !second) throw new Error('expected two sections')

    const customByRole = {
      ...sheet,
      sections: [
        {
          ...first,
          name: 'scene-a',
          role: 'intro' as const,
          bars: 4,
          moods: { ...first.moods, energy: 0.5 },
        },
        {
          ...second,
          name: 'scene-b',
          role: 'peak' as const,
          bars: 4,
          moods: { ...second.moods, energy: 0.52 },
        },
        {
          ...first,
          name: 'scene-c',
          role: 'breakdown' as const,
          bars: 4,
          moods: { ...first.moods, energy: 0.5 },
        },
      ],
    }
    const roleFx =
      compose(
        customByRole,
        outrun.library,
        'role-fx',
        { from: 0, to: 12 },
        { effects: true }
      ).find((c) => c.part === 'effects')?.notes ?? []
    expect(
      roleFx.some((n) => n.note === EFFECT_NOTES.riser && n.step === 2 * 16)
    ).toBe(true)
    expect(
      roleFx.some((n) => n.note === EFFECT_NOTES.impact && n.step === 4 * 16)
    ).toBe(true)
    expect(
      roleFx.some((n) => n.note === EFFECT_NOTES.swell && n.step === 7 * 16)
    ).toBe(true)

    // No role and non-matching names: energy jump >= +0.18 still triggers riser/impact.
    const { role: _r1, ...firstNoRole } = first
    const { role: _r2, ...secondNoRole } = second
    const customByEnergy = {
      ...sheet,
      sections: [
        {
          ...firstNoRole,
          name: 'zone-one',
          bars: 4,
          moods: { ...first.moods, energy: 0.4 },
        },
        {
          ...secondNoRole,
          name: 'zone-two',
          bars: 4,
          moods: { ...second.moods, energy: 0.8 },
        },
      ],
    }
    const deltaFx =
      compose(
        customByEnergy,
        outrun.library,
        'delta-fx',
        { from: 0, to: 8 },
        { effects: true }
      ).find((c) => c.part === 'effects')?.notes ?? []
    expect(
      deltaFx.some((n) => n.note === EFFECT_NOTES.riser && n.step === 2 * 16)
    ).toBe(true)
  })
})
