import { DRUM_NOTES, DRUM_VOICES, STEPS_PER_BAR } from '@heygrady/tone-midi'
import { describe, expect, it } from 'vite-plus/test'
import {
  assembleSong,
  assembleSongWithMotifs,
  compose,
  countBars,
  DISCO_MANIFEST,
  discoLibrary,
  discoPack,
  type Library,
  type Pattern,
  type PatternPart,
  type Progression,
  RANGES,
  readItems,
  SPACE_PROG_MANIFEST,
  type SongSheet,
  spaceProgLibrary,
  spaceProgPack,
  STYLE_BLUEPRINTS,
  writeItem,
} from '../src/index.js'

const VALID_DRUM_VOICES = new Set<string>(DRUM_VOICES)
const VALID_DRUM_NOTES = new Set<number>(Object.values(DRUM_NOTES))

const MODE_KEY: Record<string, string> = {
  major: 'C major',
  minor: 'A minor',
  dorian: 'D dorian',
  mixolydian: 'D mixolydian',
  lydian: 'F lydian',
  phrygian: 'E phrygian',
}

function makeTestSheet(
  style: 'disco' | 'space-prog',
  progression: Progression,
  layers: SongSheet['sections'][number]['layers']
): SongSheet {
  const bars = Math.max(8, progression.harmony.length)
  return {
    kind: 'sheet',
    name: `audit-${style}-${progression.name}`,
    style,
    key: MODE_KEY[progression.mode] ?? 'A minor',
    tempo: style === 'disco' ? 120 : 84,
    seed: 'catalog-audit-seed',
    phrase: 4,
    sections: [
      {
        name: 'main',
        bars,
        role: 'peak',
        harmony: progression.name,
        layers,
        moods: {
          energy: 0.75,
          density: 0.85,
          tension: 0.55,
          brightness: 0.65,
          space: 0.45,
          variation: 0.25,
        },
      },
    ],
  }
}

function countByPart(lib: Library): Record<PatternPart, number> {
  const counts: Record<PatternPart, number> = {
    drums: 0,
    fill: 0,
    bass: 0,
    chords: 0,
    arp: 0,
    lead: 0,
  }
  for (const pattern of Object.values(lib.patterns)) {
    counts[pattern.part] += 1
  }
  return counts
}

describe('Disco & Space-Prog deep pattern and progression catalog', () => {
  it('meets expanded pattern & progression depth across every role', () => {
    const discoCounts = countByPart(discoLibrary)
    expect(discoCounts.drums).toBeGreaterThanOrEqual(7)
    expect(discoCounts.fill).toBeGreaterThanOrEqual(3)
    expect(discoCounts.bass).toBeGreaterThanOrEqual(7)
    expect(discoCounts.chords).toBeGreaterThanOrEqual(6)
    expect(discoCounts.arp).toBeGreaterThanOrEqual(6)
    expect(discoCounts.lead).toBeGreaterThanOrEqual(5)
    expect(
      Object.keys(discoLibrary.progressions).length
    ).toBeGreaterThanOrEqual(10)

    const progCounts = countByPart(spaceProgLibrary)
    expect(progCounts.drums).toBeGreaterThanOrEqual(6)
    expect(progCounts.fill).toBeGreaterThanOrEqual(2)
    expect(progCounts.bass).toBeGreaterThanOrEqual(6)
    expect(progCounts.chords).toBeGreaterThanOrEqual(5)
    expect(progCounts.arp).toBeGreaterThanOrEqual(6)
    expect(progCounts.lead).toBeGreaterThanOrEqual(5)
    expect(
      Object.keys(spaceProgLibrary.progressions).length
    ).toBeGreaterThanOrEqual(10)
  })

  it.each([
    ['disco', discoLibrary, DISCO_MANIFEST],
    ['space-prog', spaceProgLibrary, SPACE_PROG_MANIFEST],
  ] as const)(
    'validates every pattern & progression in %s: syntax, drum voices, compile, register bounds, zero NaN',
    (style, lib, manifest) => {
      const progressions = Object.values(lib.progressions)
      expect(progressions.length).toBeGreaterThan(0)
      const [firstProgression] = progressions
      expect(firstProgression).toBeDefined()
      if (!firstProgression) return

      // 1. Every progression round-trips cleanly and composes non-empty chords in range.
      for (const prog of progressions) {
        const text = writeItem(prog)
        expect(
          readItems(text).problems,
          `${style} progression ${prog.name} text problems`
        ).toEqual([])

        const chordPattern = Object.values(lib.patterns).find(
          (p) => p.part === 'chords'
        )
        expect(chordPattern).toBeDefined()
        if (!chordPattern) continue

        const sheet = makeTestSheet(style, prog, {
          chords: { patterns: [chordPattern.name] },
        })
        const clips = compose(sheet, lib, sheet.seed, {
          from: 0,
          to: countBars(sheet),
        })
        const chordClip = clips.find((c) => c.part === 'chords')
        expect(
          chordClip?.notes.length ?? 0,
          `${style} progression ${prog.name} produced empty chords`
        ).toBeGreaterThan(0)
        for (const n of chordClip?.notes ?? []) {
          expect(Number.isFinite(n.step)).toBe(true)
          expect(Number.isFinite(n.length) && n.length > 0).toBe(true)
          expect(Number.isFinite(n.loudness) && n.loudness > 0).toBe(true)
          expect(n.note).toBeGreaterThanOrEqual(RANGES.chords.low)
          expect(n.note).toBeLessThanOrEqual(RANGES.chords.high)
        }
      }

      // 2. Every pattern has valid row keys, 16-step rows, zero text problems, and compiles cleanly in range.
      const baseDrum = Object.values(lib.patterns).find(
        (p) => p.part === 'drums'
      )
      expect(baseDrum).toBeDefined()
      if (!baseDrum) return

      for (const pattern of Object.values(lib.patterns) as Pattern[]) {
        const text = writeItem(pattern)
        expect(
          readItems(text).problems,
          `${style} pattern ${pattern.name} text problems`
        ).toEqual([])

        for (const bar of pattern.bars) {
          for (const [rowKey, steps] of Object.entries(bar)) {
            expect(
              steps.length,
              `${style} ${pattern.name}.${rowKey} must be ${STEPS_PER_BAR} steps`
            ).toBe(STEPS_PER_BAR)
            if (pattern.part === 'drums' || pattern.part === 'fill') {
              expect(
                VALID_DRUM_VOICES.has(rowKey),
                `${style} ${pattern.name} invalid drum voice "${rowKey}"`
              ).toBe(true)
            }
          }
        }

        const layers: SongSheet['sections'][number]['layers'] =
          pattern.part === 'fill'
            ? {
                drums: { patterns: [baseDrum.name] },
                fill: { patterns: [pattern.name] },
              }
            : { [pattern.part]: { patterns: [pattern.name] } }

        const sheet = makeTestSheet(style, firstProgression, layers)
        const clips = compose(sheet, lib, sheet.seed, {
          from: 0,
          to: countBars(sheet),
        })
        const expectedClipPart =
          pattern.part === 'fill' ? 'drums' : pattern.part
        const clip = clips.find((c) => c.part === expectedClipPart)
        expect(
          clip?.notes.length ?? 0,
          `${style} pattern ${pattern.name} produced empty clip`
        ).toBeGreaterThan(0)

        const roleSpec = manifest.roleGraph[expectedClipPart]
        for (const n of clip?.notes ?? []) {
          expect(Number.isFinite(n.step)).toBe(true)
          expect(Number.isFinite(n.length) && n.length > 0).toBe(true)
          expect(Number.isFinite(n.note)).toBe(true)
          expect(
            Number.isFinite(n.loudness) && n.loudness > 0 && n.loudness <= 127
          ).toBe(true)
          if (expectedClipPart === 'drums') {
            expect(VALID_DRUM_NOTES.has(n.note)).toBe(true)
          } else {
            const range = RANGES[expectedClipPart]
            expect(n.note).toBeGreaterThanOrEqual(range.low)
            expect(n.note).toBeLessThanOrEqual(range.high)
            if (roleSpec) {
              expect(n.note).toBeGreaterThanOrEqual(roleSpec.range[0])
              expect(n.note).toBeLessThanOrEqual(roleSpec.range[1])
            }
          }
        }
      }
    }
  )

  it.each([
    ['disco', discoPack],
    ['space-prog', spaceProgPack],
  ] as const)(
    'assembles and composes %s across every blueprint key with assembleSong & assembleSongWithMotifs',
    (style, pack) => {
      const keys = STYLE_BLUEPRINTS[style].keys
      for (const key of keys) {
        const sheet = assembleSong(
          pack,
          { style, key, targetBars: 48 },
          `catalog-key-${style}-${key}`
        )
        const clips = compose(sheet, pack.library, sheet.seed, {
          from: 0,
          to: countBars(sheet),
        })
        for (const part of [
          'drums',
          'bass',
          'chords',
          'arp',
          'lead',
        ] as const) {
          const clip = clips.find((c) => c.part === part)
          expect(
            clip?.notes.length ?? 0,
            `${style} (${key}) ${part} empty`
          ).toBeGreaterThan(0)
        }
      }

      const { sheet: motifSheet, library } = assembleSongWithMotifs(
        pack,
        { style, targetBars: 64 },
        `catalog-motif-${style}`
      )
      const motifClips = compose(motifSheet, library, motifSheet.seed, {
        from: 0,
        to: countBars(motifSheet),
      })
      for (const part of ['drums', 'bass', 'chords', 'arp', 'lead'] as const) {
        const clip = motifClips.find((c) => c.part === part)
        expect(
          clip?.notes.length ?? 0,
          `${style} motif ${part} empty`
        ).toBeGreaterThan(0)
      }
    }
  )
})
