import { describe, expect, it } from 'vite-plus/test'
import {
  assembleSong,
  compose,
  countBars,
  FORM_NAMES,
  FORMS,
  readItems,
  writeItem,
} from '../src/index.js'
import * as outrun from '../src/outrun.js'

describe('declarative song forms', () => {
  it('defines fourteen genre-native blueprints with valid loop targets', () => {
    expect(FORM_NAMES).toEqual([
      'progressive',
      'verse-chorus',
      'ambient-drift',
      'driving-opener',
      'pre-chorus-drop',
      'halftime-bridge',
      'cinematic-build',
      'minimal-hypnotic',
      'disco-groove',
      'french-filter',
      'disco-anthem',
      'prog-suite',
      'floyd-ballad',
      'space-odyssey',
    ])
    for (const name of FORM_NAMES) {
      const form = FORMS[name]
      const total = form.sections.reduce((sum, s) => sum + s.bars, 0)
      expect(total).toBeGreaterThanOrEqual(48)
      expect(total).toBeLessThanOrEqual(64)
      expect(total % form.phrase).toBe(0)
      expect(form.sections.some((s) => s.name === form.loop)).toBe(true)
    }
  })

  it.each(FORM_NAMES)(
    'assembles, round-trips, and plays a valid %s song',
    (form) => {
      const expectedBars = FORMS[form].sections.reduce(
        (sum, s) => sum + s.bars,
        0
      )
      const sheet = assembleSong(
        outrun.library,
        { style: 'nightdrive', form },
        `form-${form}`
      )
      expect(countBars(sheet)).toBe(expectedBars)
      expect(sheet.phrase).toBe(FORMS[form].phrase)
      expect(sheet.loop).toBe(FORMS[form].loop)
      expect(sheet.sections.map((s) => s.name)).toEqual(
        FORMS[form].sections.map((s) => s.name)
      )

      const text = writeItem(sheet)
      expect(readItems(text, outrun.library).problems).toEqual([])

      const clips = compose(sheet, outrun.library, sheet.seed, {
        from: 0,
        to: expectedBars,
      })
      expect(clips.length).toBeGreaterThan(0)
    }
  )

  it('uses 8-bar antecedent/consequent cadence periods in cruise and peak', () => {
    const sheet = assembleSong(
      outrun.library,
      { style: 'nightdrive', form: 'progressive', key: 'A minor' },
      'period-check'
    )
    const cruise = sheet.sections.find((s) => s.name === 'cruise')
    const peak = sheet.sections.find((s) => s.name === 'peak')
    expect(typeof cruise?.harmony).toBe('string')
    expect(typeof peak?.harmony).toBe('string')
    const cruiseProg =
      typeof cruise?.harmony === 'string'
        ? outrun.library.progressions[cruise.harmony]
        : undefined
    expect(cruiseProg?.harmony.length).toBe(8)
    expect(cruiseProg?.name.startsWith('period-')).toBe(true)
  })

  it('assigns valid role metadata to every progression in the packed library', () => {
    const progressions = Object.values(outrun.library.progressions)
    expect(progressions.length).toBeGreaterThanOrEqual(42)
    for (const progression of progressions) {
      expect(['period', 'borrow', 'slow', 'standard']).toContain(
        progression.role
      )
    }
  })
})
