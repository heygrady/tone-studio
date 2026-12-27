import { describe, expect, it } from 'vite-plus/test'
import {
  assembleSongWithMotifs,
  compose,
  countBars,
  generateMotif,
  RANGES,
  readItems,
  STYLE_NAMES,
  synthesizeLeadPattern,
  transformMotif,
  writeItem,
} from '../src/index.js'
import * as outrun from '../src/outrun.js'

describe('motif engine', () => {
  it('generates deterministic 2-bar motifs with phrasing rests', () => {
    const a = generateMotif('night-1', 'nightdrive')
    const b = generateMotif('night-1', 'nightdrive')
    expect(a).toEqual(b)
    expect(a.bars).toBe(2)
    expect(a.in).toBe('key')
    expect(a.notes.length).toBeGreaterThanOrEqual(4)
    expect(a.notes.length).toBeLessThanOrEqual(8)

    const covered = a.notes.reduce((sum, n) => sum + n.length, 0)
    // At least ~15% breathing room inside the 32-step motif.
    expect(covered).toBeLessThanOrEqual(28)
  })

  it('applies all 5 musical transformations without overlaps', () => {
    const base = generateMotif('dev-1', 'nightdrive')
    for (const kind of [
      'answer',
      'invert',
      'sequence',
      'octaveLift',
      'push',
    ] as const) {
      const next = transformMotif(base, kind)
      expect(next.notes.length).toBe(base.notes.length)
      for (let i = 0; i < next.notes.length - 1; i++) {
        const cur = next.notes[i]
        const following = next.notes[i + 1]
        if (!cur || !following) continue
        expect(cur.step + cur.length).toBeLessThanOrEqual(following.step)
      }
      if (kind === 'answer') {
        const last = next.notes.at(-1)
        const prev = next.notes.at(-2)
        expect([1, 3, 5, 8]).toContain(last?.digit)
        expect(last?.slides).toBe(false)
        // Downward tendency-tone suspension prepares the cadence (4→3, 9→8, 2→1, 6→5).
        if (prev && last) {
          expect(prev.digit).toBe(last.digit + 1)
          expect(prev.slides).toBe(false)
        }
      }
    }
  })

  it('produces barline anticipation pickups (step 14) on non-ambient motifs', () => {
    let pushed = 0
    for (let i = 0; i < 30; i++) {
      const m = generateMotif(`push-seed-${i}`, 'nightdrive')
      if (m.notes.some((n) => n.step === 14)) pushed++
    }
    expect(pushed).toBeGreaterThanOrEqual(8)
  })

  it('synthesizes valid 8-bar A/B lead patterns across all 7 styles', () => {
    for (const style of STYLE_NAMES) {
      const pattern = synthesizeLeadPattern(
        `s-${style}`,
        style,
        `lead-${style}`
      )
      expect(pattern.part).toBe('lead')
      expect(pattern.bars).toHaveLength(8)

      const text = writeItem(pattern)
      const reading = readItems(text)
      expect(reading.problems).toEqual([])
      expect(writeItem(reading.items[0] ?? pattern)).toBe(text)
    }
  })

  it('wires bespoke synthesized motifs cleanly into assembleSongWithMotifs', () => {
    const originalCount = Object.keys(outrun.library.patterns).length
    const { sheet, library } = assembleSongWithMotifs(
      outrun.library,
      { style: 'nightdrive', form: 'progressive' },
      'bespoke-42'
    )
    // Input library is never mutated.
    expect(Object.keys(outrun.library.patterns).length).toBe(originalCount)
    expect(Object.keys(library.patterns).length).toBe(originalCount + 2)

    const text = writeItem(sheet)
    expect(readItems(text, library).problems).toEqual([])

    const cruiseLead = sheet.sections.find((s) => s.name === 'cruise')?.layers
      .lead?.patterns
    const peakLead = sheet.sections.find((s) => s.name === 'peak')?.layers.lead
      ?.patterns
    expect(cruiseLead).toEqual(['motif-a-bespoke-42'])
    expect(peakLead).toEqual(['motif-a-bespoke-42', 'motif-b-bespoke-42'])

    const clips = compose(sheet, library, sheet.seed, {
      from: 0,
      to: countBars(sheet),
    })
    const lead = clips.find((c) => c.part === 'lead')
    expect(lead?.notes.length).toBeGreaterThan(0)
    for (const { note } of lead?.notes ?? []) {
      expect(note).toBeGreaterThanOrEqual(RANGES.lead.low)
      expect(note).toBeLessThanOrEqual(RANGES.lead.high)
    }
  })
})
