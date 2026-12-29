import { describe, expect, it } from 'vite-plus/test'
import {
  assembleSong,
  assembleSongWithMotifs,
  countBars,
  type GenrePack,
  startSong,
  STYLE_BLUEPRINTS,
} from '../src/index.js'
import {
  ambientPack,
  gridPack,
  nightdrivePack,
  outrunPack,
  PACK_NAMES,
  PACKS,
} from '../src/packs.js'

describe('genre packs', () => {
  it('exposes nightdrive, grid, outrun, and ambient packs cleanly', () => {
    expect(PACK_NAMES).toEqual([
      'nightdrive',
      'grid',
      'outrun',
      'ambient',
      'dreamwave',
      'darksynth',
      'starlight',
      'disco',
      'space-prog',
    ])
    expect(PACKS.nightdrive).toBe(nightdrivePack)
    expect(PACKS.grid).toBe(gridPack)
    expect(PACKS.outrun).toBe(outrunPack)
    expect(PACKS.ambient).toBe(ambientPack)

    expect(nightdrivePack.defaultStyle).toBe('nightdrive')
    expect(gridPack.defaultStyle).toBe('grid')
    expect(ambientPack.defaultStyle).toBe('ambient')
    expect(nightdrivePack.blueprint).toBe(STYLE_BLUEPRINTS.nightdrive)
    expect(gridPack.blueprint).toBe(STYLE_BLUEPRINTS.grid)
    expect(outrunPack.blueprint).toBe(STYLE_BLUEPRINTS.outrun)
    expect(ambientPack.blueprint).toBe(STYLE_BLUEPRINTS.ambient)
    expect(nightdrivePack.forms).toEqual([
      'progressive',
      'verse-chorus',
      'driving-opener',
    ])
    expect(gridPack.forms).toEqual(['progressive', 'driving-opener'])
    expect(outrunPack.forms).toEqual([
      'verse-chorus',
      'driving-opener',
      'progressive',
    ])
    expect(ambientPack.forms).toEqual(['ambient-drift'])
    expect(outrunPack.sheets).toHaveLength(16)
    expect(nightdrivePack.sheets.length).toBeGreaterThanOrEqual(4)
    expect(gridPack.sheets.length).toBeGreaterThanOrEqual(4)
    expect(ambientPack.sheets.length).toBeGreaterThanOrEqual(4)
  })

  it('plays every pack cleanly through startSong', () => {
    for (const name of PACK_NAMES) {
      const pack = PACKS[name]
      const clips = startSong(
        pack.sheets,
        pack.library,
        `pack-${name}`
      ).compose({ from: 0, to: 8 })
      expect(clips.length).toBeGreaterThan(0)
    }
  })

  it('supports third-party GenrePacks with custom blueprint and forms in assembleSong', () => {
    const customPack: GenrePack = {
      name: 'custom-orbit',
      library: outrunPack.library,
      sheets: outrunPack.sheets.slice(0, 1),
      defaultStyle: 'dreamwave',
      blueprint: {
        keys: ['D dorian'],
        tempo: [88, 88],
        drums: ['half-1'],
        calmDrums: ['soft-1'],
        fills: ['whisper-1'],
        bass: ['glide-1'],
        introBass: ['drone-1'],
        chords: ['swell-1'],
        introChords: ['halo-1'],
        arp: ['wave-1'],
        introArp: ['rain-1'],
        leads: ['requiem-1', 'echo-1'],
        hasDrums: true,
      },
      forms: ['ambient-drift'],
    }

    const assembled = assembleSong(customPack, undefined, 'custom-1')
    expect(countBars(assembled)).toBe(64)
    expect(assembled.key).toBe('D dorian')
    expect(assembled.tempo).toBe(88)
    expect(assembled.sections.map((s) => s.name)).toEqual([
      'drift-a',
      'swell',
      'drift-b',
      'glow',
    ])

    const withPackOption = assembleSong(
      outrunPack.library,
      { pack: customPack },
      'custom-1'
    )
    expect(withPackOption).toEqual(assembled)

    const withMotifs = assembleSongWithMotifs(customPack, undefined, 'custom-2')
    expect(
      Object.keys(withMotifs.sheet.patterns ?? {}).length
    ).toBeGreaterThanOrEqual(4)
    expect(
      startSong([withMotifs.sheet], customPack.library, 'play').compose({
        from: 0,
        to: 16,
      }).length
    ).toBeGreaterThan(0)
  })

  it('includes 30+ progressions in the library', () => {
    expect(
      Object.keys(outrunPack.library.progressions).length
    ).toBeGreaterThanOrEqual(30)
  })
})
