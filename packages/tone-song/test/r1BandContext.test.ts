import type { Clip, ClipNote } from '@heygrady/tone-midi'
import { describe, expect, it } from 'vite-plus/test'
import { shouldPocketDrop } from '../src/compose/breathe.js'
import { humanizeClips } from '../src/compose/humanize.js'
import {
  applyArpArticulation,
  applyChordVoiceWeighting,
  assembleSong,
  coordinateArpWithLead,
  interlockChordsUnderLead,
  SECTION_ROLES,
  STYLE_BLUEPRINTS,
  STYLE_DESCRIPTORS,
  STYLE_NAMES,
} from '../src/index.js'
import * as outrun from '../src/outrun.js'

describe('round 1 band context, note intent, and style descriptors', () => {
  it('never double-ducks arp under lead and clears stale accent tags', () => {
    const lead: ClipNote[] = [{ step: 0, length: 8, note: 69, loudness: 100 }]
    const arp: ClipNote[] = [
      {
        step: 1,
        length: 1,
        note: 64,
        loudness: 92,
        articulation: 'accent',
      }, // 5 st away -> single *0.72 duck to 66, NOT deleted or double-cut
      {
        step: 3,
        length: 1,
        note: 57,
        loudness: 92,
        articulation: 'accent',
      }, // 12 st away -> gentle -8 breathe to 84
    ]
    const coordinated = coordinateArpWithLead(arp, lead, {
      interlock: true,
      breathe: true,
    })
    expect(coordinated).toHaveLength(2)
    expect(coordinated[0]?.loudness).toBe(66)
    expect(coordinated[1]?.loudness).toBe(84)

    const finalized = applyArpArticulation(coordinated)
    for (const note of finalized) {
      if (note.loudness < 88) {
        expect(note.articulation).not.toBe('accent')
      }
    }
    expect(finalized[0]?.articulation).toBe('staccato')
  })

  it('keeps the highest sounding chord voice loudest after lead interlock octave drop', () => {
    const lead: ClipNote[] = [{ step: 0, length: 8, note: 70, loudness: 100 }]
    const rawChords: ClipNote[] = [
      { step: 0, length: 8, note: 60, loudness: 80 },
      { step: 0, length: 8, note: 64, loudness: 80 },
      { step: 0, length: 8, note: 72, loudness: 80 }, // drops octave to 60 -> 64 is now highest!
    ]
    const interlocked = interlockChordsUnderLead(rawChords, lead)
    const weighted = applyChordVoiceWeighting(interlocked)
    const highest = weighted.reduce((best, n) =>
      n.note > best.note ? n : best
    )
    expect(highest.note).toBe(64)
    expect(highest.loudness).toBe(85)
  })

  it('preserves legato: true note adjacency under swing humanization', () => {
    const bass: Clip = {
      part: 'bass',
      bars: 1,
      notes: [
        { step: 1, length: 1, note: 33, loudness: 90, legato: true },
        { step: 2, length: 2, note: 35, loudness: 90 },
      ],
    }
    const humanized = humanizeClips(
      [bass],
      { timing: 0, velocity: 0, swing: 0.14 },
      'legato-swing',
      0
    )
    const first = humanized[0]?.notes[0]
    expect(first?.legato).toBe(true)
    expect(first?.length).toBe(1)
  })

  it('fires bass pocket-drop on buildPreDropRoll even when section has a fill', () => {
    const sheet = assembleSong(
      outrun.library,
      { style: 'nightdrive', form: 'progressive' },
      'roll-pocket'
    )
    const build = sheet.sections.find((s) => s.name === 'build')
    const cruise = sheet.sections.find((s) => s.name === 'cruise')
    const fill = outrun.library.patterns['toms-1']
    expect(build).toBeDefined()
    expect(cruise).toBeDefined()
    expect(fill).toBeDefined()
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
      fill,
      true
    )
    expect(ok).toBe(true)
  })

  it('exposes exhaustive STYLE_DESCRIPTORS, strict SECTION_ROLES, and zero orphaned patterns', () => {
    expect(SECTION_ROLES).toEqual([
      'intro',
      'overture',
      'verse',
      'pre-chorus',
      'build',
      'peak',
      'vamp',
      'bridge',
      'solo',
      'breakdown',
      'reprise',
      'outro',
      'coda',
    ])
    for (const style of STYLE_NAMES) {
      const desc = STYLE_DESCRIPTORS[style]
      expect(desc.name).toBe(style)
      expect(desc.label.length).toBeGreaterThan(0)
      expect(desc.blueprint).toBe(STYLE_BLUEPRINTS[style])
    }

    const referenced = new Set<string>()
    for (const bp of Object.values(STYLE_BLUEPRINTS)) {
      for (const value of Object.values(bp)) {
        if (Array.isArray(value)) {
          for (const name of value) referenced.add(name)
        }
      }
    }
    const orphaned = Object.keys(outrun.library.patterns).filter(
      (name) => !referenced.has(name)
    )
    expect(orphaned).toEqual([])
  })
})
