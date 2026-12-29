import { Rng } from '@heygrady/tone-math'
import { describe, expect, it } from 'vite-plus/test'
import {
  assembleSong,
  assembleSongWithMotifs,
  buildArrangement,
  countBars,
  deriveCueSheet,
  discoLibrary,
  EFFECT_NOTES,
  effectiveSectionKey,
  FORM_NAMES,
  type FormName,
  outrunPack,
  SECTION_ROLES,
  sectionRoleCategory,
  type SongSheet,
  spaceProgLibrary,
  startSong,
} from '../src/index.js'

const DISCO_FORMS: readonly FormName[] = [
  'disco-groove',
  'french-filter',
  'disco-anthem',
]

const PROG_FORMS: readonly FormName[] = [
  'prog-suite',
  'floyd-ballad',
  'space-odyssey',
]

const TARGET_LENGTHS = [32, 40, 48, 56, 64] as const

describe('genre-native song forms & variable-length scaling', () => {
  it('scales all 6 Disco and Space-Prog forms cleanly across 32/40/48/56/64 bars', () => {
    const cases: Array<{
      form: FormName
      style: 'disco' | 'space-prog'
      library: typeof discoLibrary
    }> = [
      ...DISCO_FORMS.map((form) => ({
        form,
        style: 'disco' as const,
        library: discoLibrary,
      })),
      ...PROG_FORMS.map((form) => ({
        form,
        style: 'space-prog' as const,
        library: spaceProgLibrary,
      })),
    ]

    for (const { form, style, library } of cases) {
      for (const targetBars of TARGET_LENGTHS) {
        const { sheet, library: merged } = assembleSongWithMotifs(
          library,
          { style, form, targetBars },
          `${form}-${targetBars}`
        )

        expect(countBars(sheet)).toBe(targetBars)
        expect(sheet.sections.length).toBeGreaterThanOrEqual(4)

        // Every section has a valid role and smooth energy continuity.
        for (let i = 0; i < sheet.sections.length; i++) {
          const sec = sheet.sections[i]
          if (!sec) continue
          expect(sec.bars % 4).toBe(0)
          expect(sec.role).toBeDefined()
          if (sec.role) {
            expect(SECTION_ROLES).toContain(sec.role)
            expect(sectionRoleCategory(sec.role)).toBeTruthy()
          }
          if (i > 0) {
            const prev = sheet.sections[i - 1]
            if (prev) {
              const prevEnd =
                typeof prev.moods.energy === 'number'
                  ? prev.moods.energy
                  : prev.moods.energy.to
              const currStart =
                typeof sec.moods.energy === 'number'
                  ? sec.moods.energy
                  : sec.moods.energy.from
              expect(Math.abs(currStart - prevEnd)).toBeLessThanOrEqual(0.28)
            }
          }
        }

        const cue = deriveCueSheet(sheet)
        expect(cue.totalBars).toBe(targetBars)
        expect(cue.dropBar).toBeGreaterThanOrEqual(cue.introEndBar)
        expect(cue.mixOutStartBar).toBeLessThanOrEqual(targetBars)

        // Verify the entire sheet composes without missing patterns or invalid chords.
        const song = startSong([sheet], merged, 'test-seed', {
          effects: true,
          breathe: true,
          interlock: true,
        })
        const clips = song.compose({ from: 0, to: targetBars })
        expect(clips.length).toBeGreaterThan(0)
      }
    }
  })

  it('preserves chosen Synthwave FormName and roles in variable-length buildArrangement', () => {
    const synthForms: readonly FormName[] = [
      'progressive',
      'verse-chorus',
      'ambient-drift',
      'driving-opener',
      'pre-chorus-drop',
      'halftime-bridge',
      'cinematic-build',
      'minimal-hypnotic',
    ]
    for (const form of synthForms) {
      for (const targetBars of TARGET_LENGTHS) {
        const arr = buildArrangement(
          'outrun',
          targetBars,
          new Rng(`synth-${form}-${targetBars}`),
          { form }
        )
        expect(arr.name).toBe(form)
        const total = arr.sections.reduce((sum, s) => sum + s.bars, 0)
        expect(total).toBe(targetBars)
        expect(arr.sections.some((s) => s.name === arr.loop)).toBe(true)
      }
    }
    expect(FORM_NAMES.length).toBe(14)
  })
})

describe('section-level harmonic modulation (keyShift & modeShift)', () => {
  it('propagates keyShift and modeShift through effectiveSectionKey, findKey, BarInspection, and composed notes', () => {
    const baseSheet = assembleSong(
      outrunPack.library,
      { style: 'nightdrive', key: 'A minor', form: 'verse-chorus' },
      'mod-base'
    )
    const template = baseSheet.sections.find(
      (s) => s.layers.bass && s.layers.chords
    )
    expect(template).toBeDefined()
    const bassLayer = template?.layers.bass
    const chordsLayer = template?.layers.chords
    if (!template || !bassLayer || !chordsLayer) return

    const common = {
      bars: 4,
      harmony: [['i'], ['i'], ['i'], ['i']],
      layers: {
        bass: bassLayer,
        chords: chordsLayer,
      },
      moods: template.moods,
    }

    const modulatedSheet: SongSheet = {
      kind: 'sheet',
      name: 'mod-test',
      style: 'nightdrive',
      key: 'A minor',
      tempo: 110,
      seed: 'mod-test',
      phrase: 4,
      loop: 'verse',
      sections: [
        { ...common, name: 'verse', role: 'verse' },
        { ...common, name: 'bridge-lift', role: 'bridge', keyShift: 2 },
        {
          ...common,
          name: 'bridge-rel',
          role: 'bridge',
          keyShift: 3,
          modeShift: 'major',
          harmony: [['I'], ['I'], ['I'], ['I']],
        },
        { ...common, name: 'reprise', role: 'reprise' },
      ],
    }

    // Neutral section returns base key reference.
    expect(
      effectiveSectionKey(modulatedSheet, modulatedSheet.sections[0])
    ).toEqual({
      tonic: 'A',
      mode: 'minor',
      root: 9,
      scale: [0, 2, 3, 5, 7, 8, 10],
    })

    const song = startSong([modulatedSheet], outrunPack.library, 'mod-run')

    // Bar 0 (verse): A minor, neutral inspection omits keyShift/modeShift.
    expect(song.findKey(0)).toMatchObject({
      root: 'A',
      mode: 'minor',
      pitchClass: 9,
    })
    const plan0 = song.findPlan(0)
    expect(plan0?.key).toBeUndefined()
    expect(plan0?.keyShift).toBeUndefined()
    expect(plan0?.modeShift).toBeUndefined()

    // Bar 4 (bridge-lift, keyShift: +2): B minor (pitchClass 11).
    expect(song.findKey(4)).toMatchObject({
      root: 'B',
      mode: 'minor',
      pitchClass: 11,
    })
    const plan4 = song.findPlan(4)
    expect(plan4?.key).toBe('B minor')
    expect(plan4?.keyShift).toBe(2)
    expect(plan4?.modeShift).toBeUndefined()

    // Bar 8 (bridge-rel, keyShift: +3, modeShift: 'major'): C major (pitchClass 0).
    expect(song.findKey(8)).toMatchObject({
      root: 'C',
      mode: 'major',
      pitchClass: 0,
    })
    const plan8 = song.findPlan(8)
    expect(plan8?.key).toBe('C major')
    expect(plan8?.keyShift).toBe(3)
    expect(plan8?.modeShift).toBe('major')

    // Bar 12 (reprise): returns home to A minor.
    expect(song.findKey(12)).toMatchObject({
      root: 'A',
      mode: 'minor',
      pitchClass: 9,
    })

    // Composed bass notes actually transpose by +2 semitones in bridge-lift and return home on reprise.
    const clips = song.compose({ from: 0, to: 16 })
    const bass = clips.find((c) => c.part === 'bass')
    expect(bass).toBeDefined()
    const bassPcsInBar = (bar: number) =>
      new Set(
        (bass?.notes ?? [])
          .filter((n) => n.step >= bar * 16 && n.step < (bar + 1) * 16)
          .map((n) => n.note % 12)
      )

    expect(bassPcsInBar(0).has(9)).toBe(true) // A
    expect(bassPcsInBar(4).has(11)).toBe(true) // B (+2 semitones)
    expect(bassPcsInBar(8).has(0)).toBe(true) // C (+3 semitones)
    expect(bassPcsInBar(12).has(9)).toBe(true) // A (home)
  })

  it('omits harsh EDM drop-booms on solo and coda while emitting soft swell out of overture', () => {
    const { sheet, library } = assembleSongWithMotifs(
      spaceProgLibrary,
      { style: 'space-prog', form: 'prog-suite', targetBars: 56 },
      'prog-fx-test'
    )
    const song = startSong([sheet], library, 'prog-fx-run', { effects: true })
    const clips = song.compose({ from: 0, to: 56 })
    const fx = clips.find((c) => c.part === 'effects')?.notes ?? []

    // prog-suite has overture(0..8), verse(8..16), bridge(16..24), solo(24..40), reprise(40..48), coda(48..56)
    const impactsOnSolo = fx.filter(
      (n) =>
        n.note === EFFECT_NOTES.impact && n.step >= 24 * 16 && n.step < 40 * 16
    )
    const impactsOnCoda = fx.filter(
      (n) =>
        n.note === EFFECT_NOTES.impact && n.step >= 48 * 16 && n.step < 56 * 16
    )
    const swellOutOfOverture = fx.filter(
      (n) =>
        n.note === EFFECT_NOTES.swell && n.step >= 7 * 16 && n.step < 8 * 16
    )

    expect(impactsOnSolo).toHaveLength(0)
    expect(impactsOnCoda).toHaveLength(0)
    expect(swellOutOfOverture.length).toBeGreaterThan(0)
  })
})
