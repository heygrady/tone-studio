import { Rng } from '@heygrady/tone-math'
import { describe, expect, it } from 'vite-plus/test'
import {
  assembleSong,
  assembleSongWithMotifs,
  buildArrangement,
  compose,
  countBars,
  deriveCueSheet,
  FORM_NAMES,
  FORMS,
  isClosingRole,
  isOpeningRole,
  STYLE_NAMES,
  synthesizeLeadPattern,
} from '../src/index.js'
import * as outrun from '../src/outrun.js'

const startEnergy = (e: number | { from: number; to: number }) =>
  typeof e === 'number' ? e : e.from
const endEnergy = (e: number | { from: number; to: number }) =>
  typeof e === 'number' ? e : e.to

describe('variable-length buildArrangement and ArrangementCueSheet', () => {
  it.each([32, 48, 64, 80, 96])(
    'builds a phrase-aligned %d-bar arrangement with real intro, outro, and cueSheet',
    (targetBars) => {
      for (const style of ['nightdrive', 'outrun', 'ambient'] as const) {
        const form = buildArrangement(
          style,
          targetBars,
          new Rng(`arr-${style}-${targetBars}`)
        )
        const total = form.sections.reduce((sum, s) => sum + s.bars, 0)
        expect(Math.abs(total - targetBars)).toBeLessThanOrEqual(form.phrase)

        // Every section is phrase-aligned (never a 4-bar collision inside an 8-bar phrase).
        for (const section of form.sections) {
          expect(section.bars % form.phrase).toBe(0)
        }

        // Guaranteed real opening at bar 0 and real DJ-friendly closing at the end.
        expect(isOpeningRole(form.sections[0]?.role)).toBe(true)
        expect(isClosingRole(form.sections.at(-1)?.role)).toBe(true)

        // Smooth energy continuity across every adjacent boundary (<= 0.28).
        for (let i = 0; i < form.sections.length - 1; i++) {
          const cur = form.sections[i]
          const next = form.sections[i + 1]
          if (!cur || !next) continue
          const delta = Math.abs(cur.moods.energy[1] - next.moods.energy[0])
          expect(delta).toBeLessThanOrEqual(0.28)
        }

        const sheet = assembleSong(
          outrun.library,
          { style, targetBars },
          `arr-sheet-${style}-${targetBars}`
        )
        expect(sheet.cueSheet).toBeDefined()
        expect(sheet.cueSheet?.totalBars).toBe(countBars(sheet))
        expect(sheet.cueSheet?.introEndBar).toBeGreaterThanOrEqual(sheet.phrase)
        expect(sheet.cueSheet?.dropBar).toBeGreaterThanOrEqual(
          sheet.cueSheet?.introEndBar ?? 0
        )
        expect(sheet.cueSheet?.mixOutStartBar).toBeLessThan(
          sheet.cueSheet?.mixOutEndBar ?? 0
        )
        expect(sheet.cueSheet?.mixOutEndBar).toBe(countBars(sheet))

        const clips = compose(sheet, outrun.library, sheet.seed, {
          from: 0,
          to: countBars(sheet),
        })
        expect(clips.length).toBeGreaterThan(0)
      }
    }
  )

  it('has zero section-boundary mood cliffs > 0.28 across all 8 built-in forms', () => {
    for (const formName of FORM_NAMES) {
      const form = FORMS[formName]
      for (let i = 0; i < form.sections.length - 1; i++) {
        const cur = form.sections[i]
        const next = form.sections[i + 1]
        if (!cur || !next) continue
        const delta = Math.abs(cur.moods.energy[1] - next.moods.energy[0])
        expect(
          delta,
          `${formName}: ${cur.name} -> ${next.name} energy cliff ${delta.toFixed(2)}`
        ).toBeLessThanOrEqual(0.28)
      }
    }
  })

  it('respects drumBreathBars silence on build sections unless preDropRoll is true', () => {
    const base = assembleSong(
      outrun.library,
      { style: 'nightdrive', form: 'cinematic-build' },
      'breath-silence'
    )
    // `rise` (bars 24..32) has drumBreathBars: 2 and no preDropRoll flag.
    const riseIdx = base.sections.findIndex((s) => s.name === 'rise')
    expect(riseIdx).toBeGreaterThan(0)
    const riseStart = base.sections
      .slice(0, riseIdx)
      .reduce((sum, s) => sum + s.bars, 0)
    const finalBar = riseStart + (base.sections[riseIdx]?.bars ?? 8) - 1

    const silentBreath = compose(
      base,
      outrun.library,
      base.seed,
      { from: finalBar, to: finalBar + 1 },
      { effects: true }
    )
    const silentDrums =
      silentBreath.find((c) => c.part === 'drums')?.notes ?? []
    expect(silentDrums.length).toBe(0)

    // Opting in via `preDropRoll: true` restores the rising roll.
    const withRoll = {
      ...base,
      sections: base.sections.map((s) =>
        s.name === 'rise' ? { ...s, preDropRoll: true } : s
      ),
    }
    const rollClips = compose(
      withRoll,
      outrun.library,
      withRoll.seed,
      { from: finalBar, to: finalBar + 1 },
      { effects: true }
    )
    const rollDrums = rollClips.find((c) => c.part === 'drums')?.notes ?? []
    expect(rollDrums.length).toBeGreaterThanOrEqual(8)
  })

  it('synthesizes phrase-native 4-bar motifs with resolving cadences (no slice truncation)', () => {
    for (const style of STYLE_NAMES) {
      const p4 = synthesizeLeadPattern(`p4-${style}`, style, `lead4-${style}`, {
        bars: 4,
      })
      const p8 = synthesizeLeadPattern(`p8-${style}`, style, `lead8-${style}`, {
        bars: 8,
      })
      expect(p4.bars).toHaveLength(4)
      expect(p8.bars).toHaveLength(8)
      // Bar 4 (index 3) must contain melodic content (resolving cadence, not empty/truncated).
      const bar4Notes = p4.bars[3]?.notes ?? ''
      expect(/[1-9]/.test(bar4Notes)).toBe(true)
    }

    // assembleSongWithMotifs on a 4-bar phrase form populates cueSheet and native 4-bar leads.
    const { sheet } = assembleSongWithMotifs(
      outrun.library,
      { style: 'outrun', targetBars: 32 },
      'native-4bar'
    )
    expect(sheet.phrase).toBe(4)
    expect(sheet.cueSheet).toEqual(deriveCueSheet(sheet))
    for (const section of sheet.sections) {
      if (section.layers.lead) {
        for (const pName of section.layers.lead.patterns) {
          const pat = sheet.patterns?.[pName]
          expect(pat?.bars).toHaveLength(4)
        }
      }
    }
    // Verify assembled sheet energies stay smooth too.
    for (let i = 0; i < sheet.sections.length - 1; i++) {
      const a = sheet.sections[i]
      const b = sheet.sections[i + 1]
      if (!a || !b) continue
      expect(
        Math.abs(endEnergy(a.moods.energy) - startEnergy(b.moods.energy))
      ).toBeLessThanOrEqual(0.32)
    }
  })
})
