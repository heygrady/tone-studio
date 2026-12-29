import { describe, expect, it } from 'vite-plus/test'
import {
  assembleSongWithMotifs,
  compose,
  countBars,
  DISCO_MANIFEST,
  discoLibrary,
  discoPack,
  getGenreManifest,
  listGenreManifests,
  outrunPack,
  readItems,
  SPACE_PROG_MANIFEST,
  spaceProgLibrary,
  spaceProgPack,
  STYLE_BLUEPRINTS,
  STYLE_DESCRIPTORS,
  writeItem,
} from '../src/index.js'

function blueprintRefs(style: 'disco' | 'space-prog'): Set<string> {
  const bp = STYLE_BLUEPRINTS[style]
  return new Set([
    ...bp.drums,
    ...bp.calmDrums,
    ...bp.fills,
    ...bp.bass,
    ...bp.introBass,
    ...bp.chords,
    ...bp.introChords,
    ...bp.arp,
    ...bp.introArp,
    ...bp.leads,
  ])
}

describe('Wave C Genre #2 (disco) & Genre #3 (space-prog) packs and manifests', () => {
  it('registers DISCO_MANIFEST and SPACE_PROG_MANIFEST alongside synthwave', () => {
    const ids = listGenreManifests().map((m) => m.id)
    expect(ids).toContain('synthwave')
    expect(ids).toContain('disco')
    expect(ids).toContain('space-prog')
    expect(getGenreManifest('disco')).toBe(DISCO_MANIFEST)
    expect(getGenreManifest('space-prog')).toBe(SPACE_PROG_MANIFEST)

    // Verify style descriptors carry idiomatic groove parameters.
    expect(STYLE_DESCRIPTORS.disco.groove.swing).toBe(0.1)
    expect(STYLE_DESCRIPTORS.disco.strumMs).toBe(5)
    expect(STYLE_DESCRIPTORS['space-prog'].groove.swing).toBe(0.05)
    expect(STYLE_DESCRIPTORS['space-prog'].strumMs).toBe(10)
  })

  it('has zero orphaned patterns and valid text round-trips in discoLibrary & spaceProgLibrary', () => {
    for (const [style, lib] of [
      ['disco', discoLibrary],
      ['space-prog', spaceProgLibrary],
    ] as const) {
      const refs = blueprintRefs(style)
      for (const name of Object.keys(lib.patterns)) {
        expect(refs.has(name), `${style} orphaned pattern: ${name}`).toBe(true)
        const pattern = lib.patterns[name]
        expect(pattern).toBeDefined()
        if (!pattern) continue
        const text = writeItem(pattern)
        expect(readItems(text).problems).toEqual([])
      }
      for (const name of refs) {
        expect(
          lib.patterns[name],
          `${style} missing pattern: ${name}`
        ).toBeDefined()
      }
      expect(Object.keys(lib.progressions).length).toBeGreaterThanOrEqual(6)
    }
  })

  it.each([
    ['disco', discoPack, 114, 124],
    ['space-prog', spaceProgPack, 74, 102],
  ] as const)(
    'composes %s via assembleSongWithMotifs with valid cueSheet and all 5 band parts',
    (style, pack, minBpm, maxBpm) => {
      const { sheet, library } = assembleSongWithMotifs(
        pack,
        { targetBars: 64 },
        `wave-c-${style}`
      )
      expect(sheet.style).toBe(style)
      expect(sheet.tempo).toBeGreaterThanOrEqual(minBpm)
      expect(sheet.tempo).toBeLessThanOrEqual(maxBpm)
      expect(sheet.cueSheet).toBeDefined()
      expect(sheet.cueSheet?.totalBars).toBe(countBars(sheet))
      expect(sheet.cueSheet?.introEndBar).toBeGreaterThanOrEqual(sheet.phrase)
      expect(sheet.cueSheet?.mixOutStartBar).toBeLessThan(
        sheet.cueSheet?.mixOutEndBar ?? 0
      )

      const clips = compose(sheet, library, sheet.seed, {
        from: 0,
        to: countBars(sheet),
      })
      for (const part of ['drums', 'bass', 'chords', 'arp', 'lead'] as const) {
        const clip = clips.find((c) => c.part === part)
        expect(
          clip?.notes.length ?? 0,
          `${style} ${part} notes`
        ).toBeGreaterThan(0)
      }

      // Also works cleanly when assembled against generic `outrunPack` (DJ fallback path).
      const viaOutrun = assembleSongWithMotifs(
        outrunPack,
        { style, targetBars: 48 },
        `wave-c-via-outrun-${style}`
      )
      const fallbackClips = compose(
        viaOutrun.sheet,
        outrunPack.library,
        viaOutrun.sheet.seed,
        { from: 0, to: countBars(viaOutrun.sheet) }
      )
      expect(
        fallbackClips.find((c) => c.part === 'drums')?.notes.length ?? 0
      ).toBeGreaterThan(0)
    }
  )
})
