import { describe, expect, it } from 'vite-plus/test'
import {
  assembleSong,
  compose,
  countBars,
  PACKS,
  RANGES,
  readItems,
  startSong,
  STYLE_NAMES,
  writeItem,
} from '../src/index.js'
import * as outrun from '../src/outrun.js'

describe('assembleSong', () => {
  it('is deterministic for the same seed and options', () => {
    const a = assembleSong(
      outrun.library,
      { style: 'nightdrive', form: 'progressive' },
      'highway-1'
    )
    const b = assembleSong(
      outrun.library,
      { style: 'nightdrive', form: 'progressive' },
      'highway-1'
    )
    expect(a).toEqual(b)
    expect(countBars(a)).toBe(64)
    expect(a.loop).toBe('cruise')
    expect(a.sections.map((s) => s.name)).toEqual([
      'intro',
      'build',
      'cruise',
      'breakdown',
      'peak',
      'outro',
    ])
  })

  it('produces genuinely distinct songs across 20 seeds', () => {
    const keys = new Set<string>()
    const tempos = new Set<number>()
    const signatures = new Set<string>()
    for (let i = 0; i < 20; i++) {
      const sheet = assembleSong(
        outrun.library,
        { style: 'nightdrive' },
        `seed-${i}`
      )
      keys.add(sheet.key)
      tempos.add(sheet.tempo)
      signatures.add(
        JSON.stringify(
          sheet.sections.map((s) => [
            s.harmony,
            s.layers.drums?.patterns,
            s.layers.bass?.patterns,
            s.layers.lead?.patterns,
          ])
        )
      )
    }
    expect(keys.size).toBeGreaterThanOrEqual(4)
    expect(tempos.size).toBeGreaterThanOrEqual(5)
    expect(signatures.size).toBe(20)
  })

  it('generates valid, playable, range-safe songs for all 7 styles', () => {
    for (const style of STYLE_NAMES) {
      const sheet = assembleSong(outrun.library, { style }, `style-${style}`)
      expect(sheet.style).toBe(style)
      const bars = countBars(sheet)
      expect(bars).toBeGreaterThanOrEqual(48)
      expect(bars).toBeLessThanOrEqual(64)

      // Clean text format round-trip with zero validation problems.
      const styleLib = PACKS[style]?.library
      const combinedLib = styleLib
        ? {
            patterns: { ...outrun.library.patterns, ...styleLib.patterns },
            progressions: {
              ...outrun.library.progressions,
              ...styleLib.progressions,
            },
          }
        : outrun.library
      const text = writeItem(sheet)
      const reading = readItems(text, combinedLib)
      expect(reading.problems).toEqual([])

      // Plays cleanly with no illegal overlaps and every pitched note in range.
      const clips = compose(sheet, outrun.library, sheet.seed, {
        from: 0,
        to: countBars(sheet),
      })
      expect(clips.length).toBeGreaterThan(0)
      for (const { part, notes } of clips) {
        if (part === 'drums' || part === 'effects') continue
        if (part !== 'chords') {
          for (let i = 0; i < notes.length - 1; i++) {
            const note = notes[i]
            const next = notes[i + 1]
            if (!note || !next) continue
            const overlap = note.step + note.length - next.step
            if (overlap > 0) expect(overlap).toBe(0.5)
          }
        }
        const { low, high } = RANGES[part]
        for (const { note } of notes) {
          expect(note).toBeGreaterThanOrEqual(low)
          expect(note).toBeLessThanOrEqual(high)
        }
      }

      // Smooth voice leading across the whole generated song.
      const chords = clips.find((c) => c.part === 'chords')?.notes ?? []
      const strikes = [...Map.groupBy(chords, ({ step }) => step).values()].map(
        (notes) => notes.map(({ note }) => note).sort((a, b) => a - b)
      )
      for (let i = 0; i < strikes.length - 1; i++) {
        const a = strikes[i]
        const b = strikes[i + 1]
        if (!a || !b) continue
        for (let v = 0; v < a.length; v++) {
          expect(
            Math.abs((b[v] ?? a[v] ?? 0) - (a[v] ?? 0))
          ).toBeLessThanOrEqual(7)
        }
      }
    }
  })

  it('respects preferredPatterns and avoidPatterns weights', () => {
    const avoided = new Set(['roll-1', 'glide-1', 'strike-1'])
    let preferredHits = 0
    for (let i = 0; i < 20; i++) {
      const sheet = assembleSong(
        outrun.library,
        {
          style: 'nightdrive',
          form: 'progressive',
          preferredPatterns: ['soar-lead-1'],
          avoidPatterns: [...avoided],
        },
        `bias-${i}`
      )
      const peak = sheet.sections.find((s) => s.name === 'peak')
      const peakBass = peak?.layers.bass?.patterns ?? []
      expect(peakBass).not.toContain('roll-1')
      expect(peakBass).not.toContain('glide-1')
      const peakLead = peak?.layers.lead?.patterns ?? []
      if (peakLead.includes('soar-lead-1')) preferredHits++
    }
    expect(preferredHits).toBeGreaterThanOrEqual(10)
  })

  it('supports seamless transitions from assembled songs via startSong', () => {
    const a = assembleSong(
      outrun.library,
      { style: 'nightdrive', form: 'progressive' },
      'a'
    )
    const b = assembleSong(
      outrun.library,
      { style: 'grid', form: 'progressive' },
      'b'
    )
    const song = startSong([a], outrun.library, 'flow')
    song.compose({ from: 0, to: 8 })
    expect(song.transitionTo(b, { tempoBars: 4 })).toBe(8)
    expect(song.findSheet(8).name).toBe(b.name)
    expect(song.findKey(8).root).toBe(b.key.split(' ')[0])
  })

  it('includes 2-bar pre-drop drum breaths and beatless ambient output', () => {
    const nd = assembleSong(
      outrun.library,
      { style: 'nightdrive', form: 'progressive' },
      'breath'
    )
    const build = nd.sections.find((s) => s.name === 'build')
    const cruise = nd.sections.find((s) => s.name === 'cruise')
    const breakdown = nd.sections.find((s) => s.name === 'breakdown')
    expect(build?.layers.drums?.bars).toEqual({ from: 0, to: 6 })
    expect(cruise?.layers.drums?.bars).toBeUndefined()
    expect(breakdown?.layers.drums?.bars).toEqual({ from: 0, to: 6 })

    const ambient = assembleSong(outrun.library, { style: 'ambient' }, 'calm')
    expect(
      ambient.sections.every((s) => !s.layers.drums && !s.layers.fill)
    ).toBe(true)
  })

  it('resolves sheet-local patterns and progressions before falling back to library', () => {
    const base = assembleSong(
      outrun.library,
      { style: 'nightdrive', form: 'progressive' },
      'local-override'
    )
    const customProgName = 'local-prog-1'
    const first = base.sections[0]
    if (!first) throw new Error('expected first section')

    // Override both a brand-new progression and an existing library pattern (`roll-1`).
    const selfContained = {
      ...base,
      patterns: {
        'roll-1': {
          kind: 'pattern' as const,
          name: 'roll-1',
          part: 'bass' as const,
          in: 'chord' as const,
          bars: [{ notes: '1---------------' }],
        },
      },
      progressions: {
        [customProgName]: {
          kind: 'progression' as const,
          name: customProgName,
          mode: 'minor' as const,
          harmony: [['i'], ['VI'], ['III'], ['VII']] as [string][],
        },
      },
      sections: [
        {
          ...first,
          bars: 4,
          harmony: customProgName,
          layers: {
            ...first.layers,
            bass: { patterns: ['roll-1'] },
          },
          moods: {
            ...first.moods,
            density: 1,
            variation: 0,
          },
        },
        ...base.sections.slice(1),
      ],
    }

    const clips = startSong(
      [selfContained],
      outrun.library,
      'local-seed'
    ).compose({ from: 0, to: 4 })
    const bass = clips.find((c) => c.part === 'bass')
    expect(bass?.notes).toHaveLength(4)
    expect(bass?.notes.every((n) => n.length === 16)).toBe(true)
  })

  it('preserves explicit tempo verbatim and assigns typed Section.role fields', () => {
    const dream = assembleSong(
      outrun.library,
      { style: 'dreamwave', form: 'progressive', tempo: 112 },
      'explicit-tempo'
    )
    expect(dream.tempo).toBe(112)
    expect(dream.sections.map((s) => s.role)).toEqual([
      'intro',
      'build',
      'peak',
      'breakdown',
      'peak',
      'outro',
    ])
  })
})
