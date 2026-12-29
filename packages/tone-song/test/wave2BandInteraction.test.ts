import { type Clip, DRUM_NOTES } from '@heygrady/tone-midi'
import { describe, expect, it } from 'vite-plus/test'
import { shouldPocketDrop } from '../src/compose/breathe.js'
import { humanizeClips } from '../src/compose/humanize.js'
import {
  assembleSong,
  assembleSongWithMotifs,
  compose,
  FORM_NAMES,
  FORMS,
  interlockChordsUnderLead,
} from '../src/index.js'
import * as outrun from '../src/outrun.js'

describe('wave 2 band interaction and producer moments', () => {
  it('swings odd-16th bass and off-16th kick ghost notes together with hats', () => {
    const bass: Clip = {
      part: 'bass',
      bars: 1,
      notes: [
        { step: 0, length: 1, note: 33, loudness: 96 },
        { step: 1, length: 1, note: 33, loudness: 84 },
        { step: 4, length: 1, note: 36, loudness: 96 },
        { step: 5, length: 1, note: 36, loudness: 84 },
      ],
    }
    const drums: Clip = {
      part: 'drums',
      bars: 1,
      notes: [
        { step: 0, length: 1, note: DRUM_NOTES.kick, loudness: 110 },
        { step: 3, length: 1, note: DRUM_NOTES.kick, loudness: 70 },
        { step: 1, length: 1, note: DRUM_NOTES.hat, loudness: 80 },
      ],
    }
    const out = humanizeClips(
      [bass, drums],
      { timing: 0, velocity: 0, swing: 0.14 },
      'swing-lock',
      0
    )
    const outBass = out.find((c) => c.part === 'bass')?.notes ?? []
    const outDrums = out.find((c) => c.part === 'drums')?.notes ?? []

    // Downbeat bass/kick stay locked at 0 and 4; odd-16th bass & kick swing by +0.14.
    expect(outBass.map((n) => n.step)).toEqual([0, 1.14, 4, 5.14])
    expect(
      outDrums.find((n) => n.note === DRUM_NOTES.kick && n.step === 0)
    ).toBeDefined()
    expect(
      outDrums.find((n) => n.note === DRUM_NOTES.kick && n.step === 3.14)
    ).toBeDefined()
    expect(outDrums.find((n) => n.note === DRUM_NOTES.hat)?.step).toBe(1.14)
  })

  it('ducks conflicting chord tone loudness when octave-down hits bass ceiling', () => {
    const lead = [{ step: 0, length: 8, note: 58, loudness: 100 }]
    const chords = [
      { step: 0, length: 8, note: 57, loudness: 90 }, // 1 semitone below lead, cannot drop octave
      { step: 0, length: 8, note: 72, loudness: 90 }, // drops cleanly to 60 -> still >= 56, wait: 60 >= 56 so ducks too
    ]
    const result = interlockChordsUnderLead(chords, lead)
    expect(result[0]?.note).toBe(57)
    expect(result[0]?.loudness).toBeLessThan(90)
  })

  it('triggers shouldPocketDrop on climax drops whose ramp peaks >= 0.70', () => {
    const sheet = assembleSong(
      outrun.library,
      { style: 'nightdrive', form: 'progressive' },
      'pocket-ramp'
    )
    const build = sheet.sections.find((s) => s.name === 'build')
    const cruise = sheet.sections.find((s) => s.name === 'cruise')
    expect(build).toBeDefined()
    expect(cruise).toBeDefined()
    if (!build || !cruise) return

    const ok = shouldPocketDrop(
      {
        sheet,
        section: build,
        start: 8,
        bar: build.bars - 1,
        round: 0,
        seed: sheet.seed,
      },
      {
        sheet,
        section: cruise,
        start: 16,
        bar: 0,
        round: 0,
        seed: sheet.seed,
      },
      undefined
    )
    expect(ok).toBe(true)
  })

  it('fires buildPreDropRoll on the final bar of build sections with drumBreathBars', () => {
    const sheet = assembleSong(
      outrun.library,
      { style: 'nightdrive', form: 'progressive' },
      'predrop-roll'
    )
    // build is bars 8..15; final bar is 15.
    const clips = compose(
      sheet,
      outrun.library,
      sheet.seed,
      { from: 15, to: 16 },
      { effects: true }
    )
    const drums = clips.find((c) => c.part === 'drums')?.notes ?? []
    expect(drums.length).toBeGreaterThanOrEqual(8)
  })

  it('supports all 8 song forms in assembleSongWithMotifs without clobbering curated patterns', () => {
    for (const form of FORM_NAMES) {
      const { sheet, library } = assembleSongWithMotifs(
        outrun.library,
        { style: 'nightdrive', form },
        `all-forms-${form}`
      )
      const introOrBreak = sheet.sections.find(
        (s) =>
          (s.role === 'intro' ||
            s.role === 'breakdown' ||
            s.role === 'outro') &&
          s.layers.arp !== undefined
      )
      if (introOrBreak) {
        expect(introOrBreak.layers.arp?.patterns).toContain(
          `motif-arp-all-forms-${form}`
        )
      }
      const clips = compose(sheet, library, sheet.seed, { from: 0, to: 16 })
      expect(clips.length).toBeGreaterThan(0)
    }
  })

  it('schedules reachable bass-solo and drum-break producer moments', () => {
    const bridgeSheet = assembleSong(
      outrun.library,
      { style: 'nightdrive', form: 'halftime-bridge' },
      'moment-bass'
    )
    const bridge = bridgeSheet.sections.find((s) => s.moment === 'bass-solo')
    expect(bridge).toBeDefined()
    expect(
      bridge?.layers.bass?.patterns.some((p) => p.startsWith('bass-solo-'))
    ).toBe(true)
    expect(bridge?.layers.chords).toBeUndefined()
    expect(bridge?.layers.lead).toBeUndefined()

    const openerSheet = assembleSong(
      outrun.library,
      { style: 'outrun', form: 'driving-opener' },
      'moment-drum'
    )
    const dropBreak = openerSheet.sections.find(
      (s) => s.moment === 'drum-break'
    )
    expect(dropBreak).toBeDefined()
    expect(dropBreak?.layers.drums).toBeDefined()
    expect(dropBreak?.layers.bass).toBeUndefined()
    expect(dropBreak?.layers.chords).toBeUndefined()
    expect(dropBreak?.layers.arp).toBeUndefined()
    expect(dropBreak?.layers.lead).toBeUndefined()

    // Peak sections do not cut drums 2 bars early via drumBreathBars.
    for (const form of Object.values(FORMS)) {
      for (const sec of form.sections) {
        if (sec.role === 'peak') {
          expect(sec.drumBreathBars).toBeUndefined()
        }
      }
    }
  })
})
