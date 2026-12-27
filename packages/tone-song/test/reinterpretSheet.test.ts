import { describe, expect, it } from 'vite-plus/test'
import {
  compose,
  countBars,
  RANGES,
  readItems,
  reinterpretSheet,
  startSong,
  STYLE_NAMES,
  type StyleProfile,
  STYLES,
  writeItem,
} from '../src/index.js'
import * as outrun from '../src/outrun.js'

const pulseSheet = outrun.sheets.find((s) => s.name === 'pulse-song-1')
const orbitSheet = outrun.sheets.find((s) => s.name === 'orbit-1')
if (!pulseSheet || !orbitSheet) {
  throw new Error('Expected pulse-song-1 and orbit-1 in packed outrun sheets')
}

describe('style re-interpretation', () => {
  it('re-interprets every packed sheet into every built-in style cleanly', () => {
    for (const styleName of STYLE_NAMES) {
      for (const sheet of outrun.sheets) {
        const result = reinterpretSheet(sheet, styleName, {
          library: outrun.library,
        })
        expect(result.style).toBe(styleName)
        expect(result.name).toBe(`${sheet.name}-${styleName}`)

        // Round-trips cleanly through the text format and library validator.
        const text = writeItem(result)
        const reading = readItems(text, outrun.library)
        expect(reading.problems).toEqual([])

        // Plays through with no illegal overlaps and every pitched note in range.
        const bars = countBars(result)
        const clips = compose(result, outrun.library, result.seed, {
          from: 0,
          to: bars,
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
      }
    }
  }, 20_000)

  it('gives ambient beatless, spacious, slower output while keeping keepDrums opt-in', () => {
    const ambient = reinterpretSheet(pulseSheet, 'ambient', {
      library: outrun.library,
    })
    expect(ambient.tempo).toBeLessThan(pulseSheet.tempo)
    expect(
      ambient.sections.every((s) => !s.layers.drums && !s.layers.fill)
    ).toBe(true)

    const ambientDrums = reinterpretSheet(pulseSheet, 'ambient', {
      library: outrun.library,
      keepDrums: true,
    })
    expect(ambientDrums.sections.some((s) => Boolean(s.layers.drums))).toBe(
      true
    )

    const clips = compose(ambient, outrun.library, ambient.seed, {
      from: 0,
      to: countBars(ambient),
    })
    expect(clips.some((c) => c.part === 'drums')).toBe(false)
    expect(clips.some((c) => c.part === 'chords')).toBe(true)
  })

  it('shifts darksynth heavier, faster, darker, and transposed down a step', () => {
    const dark = reinterpretSheet(orbitSheet, 'darksynth', {
      library: outrun.library,
    })
    expect(dark.tempo).toBeGreaterThan(orbitSheet.tempo)
    expect(dark.key).toBe('Bb major')
    expect(dark.sections[0]?.moods.tension).not.toBe(
      orbitSheet.sections[0]?.moods.tension
    )
    expect(
      dark.sections.some((s) => s.layers.bass?.patterns.includes('stab-1'))
    ).toBe(true)
  })

  it('shifts starlight brighter and up a whole step', () => {
    const bright = reinterpretSheet(pulseSheet, 'starlight', {
      library: outrun.library,
    })
    expect(bright.key).toBe('B minor')
    expect(
      bright.sections.every((s) => {
        const b = s.moods.brightness
        return typeof b === 'number' ? b >= 0.6 : b.from >= 0.6 && b.to >= 0.6
      })
    ).toBe(true)
  })

  it('supports custom style profiles and works without a library', () => {
    const custom: StyleProfile = {
      name: 'minimal',
      description: 'Sparse custom test style',
      tempo: { scale: 0.9, min: 70, max: 95 },
      moods: { density: { scale: 0.5 }, space: { offset: 0.2 } },
      swapPatterns: {
        drums: { 'drive-1': ['nonexistent-pattern'] },
      },
    }
    const result = reinterpretSheet(pulseSheet, custom)
    expect(result.style).toBe('minimal')
    expect(result.name).toBe('pulse-song-1-minimal')
    expect(result.tempo).toBe(94)

    // With library, missing substitution patterns safely fall back to the original.
    const checked = reinterpretSheet(pulseSheet, custom, {
      library: outrun.library,
    })
    expect(checked.sections[1]?.layers.drums?.patterns).toContain('drive-1')
  })

  it('transitions smoothly between original and re-interpreted sheets in startSong', () => {
    const dream = reinterpretSheet(pulseSheet, 'dreamwave', {
      library: outrun.library,
    })
    const dark = reinterpretSheet(pulseSheet, 'darksynth', {
      library: outrun.library,
    })
    const song = startSong([dream], outrun.library, 'style-flow')
    song.compose({ from: 0, to: 8 })
    const switchBar = song.transitionTo(dark, { tempoBars: 8 })
    expect(switchBar).toBe(8)
    expect(song.findSheet(7).style).toBe('dreamwave')
    expect(song.findSheet(8).style).toBe('darksynth')
    expect(song.findTempo(8)).toBeCloseTo(dream.tempo)
    expect(song.findTempo(12)).toBeCloseTo((dream.tempo + dark.tempo) / 2)
    expect(song.findTempo(16)).toBe(dark.tempo)

    const chords = song
      .compose({ from: 4, to: 16 })
      .find((c) => c.part === 'chords')
    const strikes = [
      ...Map.groupBy(chords?.notes ?? [], ({ step }) => step).values(),
    ].map((notes) => notes.map(({ note }) => note).sort((a, b) => a - b))
    for (let i = 0; i < strikes.length - 1; i++) {
      const a = strikes[i]
      const b = strikes[i + 1]
      if (!a || !b) continue
      for (let v = 0; v < a.length; v++) {
        expect(Math.abs((b[v] ?? a[v] ?? 0) - (a[v] ?? 0))).toBeLessThanOrEqual(
          6
        )
      }
    }
  })

  it('shapes grid style with hypnotic arps and dynamic drum restraint', () => {
    const grid = reinterpretSheet(pulseSheet, 'grid', {
      library: outrun.library,
    })
    expect(grid.style).toBe('grid')
    expect(grid.tempo).toBeGreaterThanOrEqual(92)
    expect(grid.tempo).toBeLessThanOrEqual(116)
    // Calm intro keeps drums restrained or omitted; peak surges with drums and arps.
    const intro = grid.sections[0]
    const peak = grid.sections[2]
    expect(intro?.layers.drums).toBeUndefined()
    expect(peak?.layers.drums?.patterns.length).toBeGreaterThan(0)
    expect(
      grid.sections.some(
        (s) =>
          s.layers.arp?.patterns.includes('motor-1') ||
          s.layers.arp?.patterns.includes('spiral-1')
      )
    ).toBe(true)
    expect(
      grid.sections.some((s) => s.layers.bass?.patterns.includes('sub-pulse-1'))
    ).toBe(true)
  })

  it('shapes nightdrive style in a warm nocturnal 96-108 BPM pocket', () => {
    const night = reinterpretSheet(pulseSheet, 'nightdrive', {
      library: outrun.library,
    })
    expect(night.style).toBe('nightdrive')
    expect(night.tempo).toBeGreaterThanOrEqual(96)
    expect(night.tempo).toBeLessThanOrEqual(108)
    expect(
      night.sections.every((s) => {
        const b = s.moods.brightness
        return typeof b === 'number'
          ? b <= 0.72
          : b.from <= 0.72 && b.to <= 0.72
      })
    ).toBe(true)
    expect(
      night.sections.every((s) => {
        const sp = s.moods.space
        return typeof sp === 'number'
          ? sp >= 0.58
          : sp.from >= 0.58 && sp.to >= 0.58
      })
    ).toBe(true)
  })

  it('is deterministic and exposes all style presets', () => {
    expect(Object.keys(STYLES)).toEqual([...STYLE_NAMES])
    const a = reinterpretSheet(pulseSheet, 'dreamwave', {
      library: outrun.library,
      seed: 'take-1',
    })
    const b = reinterpretSheet(pulseSheet, 'dreamwave', {
      library: outrun.library,
      seed: 'take-1',
    })
    expect(a).toEqual(b)
  })
})
