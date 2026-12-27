import { describe, expect, it } from 'vite-plus/test'
import { startSong } from '../src/index.js'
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
    expect(PACK_NAMES).toEqual(['nightdrive', 'grid', 'outrun', 'ambient'])
    expect(PACKS.nightdrive).toBe(nightdrivePack)
    expect(PACKS.grid).toBe(gridPack)
    expect(PACKS.outrun).toBe(outrunPack)
    expect(PACKS.ambient).toBe(ambientPack)

    expect(nightdrivePack.defaultStyle).toBe('nightdrive')
    expect(gridPack.defaultStyle).toBe('grid')
    expect(ambientPack.defaultStyle).toBe('ambient')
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

  it('includes 30+ progressions in the library', () => {
    expect(
      Object.keys(outrunPack.library.progressions).length
    ).toBeGreaterThanOrEqual(30)
  })
})
