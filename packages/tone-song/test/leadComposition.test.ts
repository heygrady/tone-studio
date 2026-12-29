import { describe, expect, it } from 'vite-plus/test'
import {
  assembleSongWithMotifs,
  generateMotif,
  LEAD_STRUCTURES,
  readItems,
  synthesizeLeadPattern,
  transformMotif,
  writeItem,
} from '../src/index.js'
import * as outrun from '../src/outrun.js'

describe('lead composition upgrades', () => {
  it('gives ambient and dreamwave varied rhythmic templates across seeds', () => {
    const ambientRhythms = new Set<string>()
    const dreamwaveRhythms = new Set<string>()
    for (let i = 0; i < 30; i++) {
      const am = generateMotif(`amb-${i}`, 'ambient')
      const dw = generateMotif(`drm-${i}`, 'dreamwave')
      ambientRhythms.add(am.notes.map((n) => `${n.step}:${n.length}`).join(','))
      dreamwaveRhythms.add(
        dw.notes.map((n) => `${n.step}:${n.length}`).join(',')
      )
    }
    expect(ambientRhythms.size).toBeGreaterThanOrEqual(3)
    expect(dreamwaveRhythms.size).toBeGreaterThanOrEqual(3)
  })

  it('targets active chord tones on strong beats when chordDegreesAtStep is provided', () => {
    // Bar 1 (0..15): tonic triad {1, 3, 5}; Bar 2 (16..31): IV triad {4, 6, 8}
    const chordDegreesAtStep = (step: number): readonly number[] =>
      step < 16 ? [1, 3, 5] : [4, 6, 8]

    let strongCount = 0
    let chordToneHits = 0
    for (let i = 0; i < 25; i++) {
      const motif = generateMotif(`chord-aware-${i}`, 'outrun', {
        chordDegreesAtStep,
      })
      for (const note of motif.notes) {
        if (note.step % 8 !== 0) continue
        strongCount++
        const allowed = chordDegreesAtStep(note.step)
        if (allowed.includes(note.digit)) chordToneHits++
      }
    }
    expect(strongCount).toBeGreaterThan(20)
    // With 85% chord-tone snap probability on strong beats, hit rate is comfortably > 70%.
    expect(chordToneHits / strongCount).toBeGreaterThan(0.7)
  })

  it('supports truncate and augment transforms without overlaps', () => {
    const base = generateMotif('xf-1', 'outrun')
    const truncated = transformMotif(base, 'truncate')
    expect(truncated.notes.length).toBeGreaterThan(0)
    expect(truncated.notes.every((n) => n.step < 16)).toBe(true)

    const augmented = transformMotif(base, 'augment')
    expect(augmented.notes.length).toBeGreaterThan(0)
    expect(augmented.notes.every((n) => n.step + n.length <= 32)).toBe(true)
    for (let i = 0; i < augmented.notes.length - 1; i++) {
      const cur = augmented.notes[i]
      const next = augmented.notes[i + 1]
      if (!cur || !next) continue
      expect(cur.step + cur.length).toBeLessThanOrEqual(next.step)
    }
  })

  it('synthesizes all 5 distinct 8-bar melodic macro-structures cleanly', () => {
    const outputs = new Set<string>()
    for (const structure of LEAD_STRUCTURES) {
      const pattern = synthesizeLeadPattern(
        'struct-seed',
        'nightdrive',
        `lead-${structure}`,
        { structure }
      )
      expect(pattern.bars).toHaveLength(8)
      const text = writeItem(pattern)
      const parsed = readItems(text)
      expect(parsed.problems).toEqual([])
      outputs.add(pattern.bars.map((b) => b.notes).join('|'))
    }
    expect(outputs.size).toBe(5)
  })

  it('produces Verse vs Chorus register contrast in assembleSongWithMotifs', () => {
    let chorusHigherCount = 0
    for (let i = 0; i < 20; i++) {
      const { sheet } = assembleSongWithMotifs(
        outrun.library,
        { style: 'outrun', form: 'progressive' },
        `vc-${i}`
      )
      const verse = sheet.patterns?.[`motif-a-vc-${i}`]
      const chorus = sheet.patterns?.[`motif-b-vc-${i}`]
      expect(verse).toBeDefined()
      expect(chorus).toBeDefined()
      const verseLifts = (verse?.bars ?? []).reduce(
        (sum, b) => sum + ((b.octave ?? '').match(/\^/g)?.length ?? 0),
        0
      )
      const chorusLifts = (chorus?.bars ?? []).reduce(
        (sum, b) => sum + ((b.octave ?? '').match(/\^/g)?.length ?? 0),
        0
      )
      if (chorusLifts > verseLifts) chorusHigherCount++
    }
    expect(chorusHigherCount).toBeGreaterThanOrEqual(15)
  })
})
