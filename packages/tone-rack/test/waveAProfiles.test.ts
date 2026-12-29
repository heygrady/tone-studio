import { describe, expect, it } from 'vite-plus/test'
import {
  canPlay,
  CAST_POOLS,
  INSTRUMENT_CATALOG,
  SYNTHS,
} from '../src/profiles/index.js'

const WAVE_A_PROFILES = [
  'funk-strat',
  'gilmour-lead',
  'pink-arp-guitar',
  'funk-clav',
  'electric-sitar',
  'nylon-pluck',
  'hammond-b3',
  'farfisa-prog',
  'disco-organ',
  'rhodes-suitcase',
] as const

describe('Wave A pure-synth profiles & catalog', () => {
  it('registers all 10 new guitar, organ, clav, and Rhodes profiles in SYNTHS and INSTRUMENT_CATALOG', () => {
    for (const name of WAVE_A_PROFILES) {
      expect(Object.hasOwn(SYNTHS, name)).toBe(true)
      expect(Object.hasOwn(INSTRUMENT_CATALOG, name)).toBe(true)
      expect(canPlay(SYNTHS[name], 60)).toBe(true)
      expect(INSTRUMENT_CATALOG[name].genres?.length).toBeGreaterThan(0)
    }
    expect(Object.keys(SYNTHS)).toHaveLength(39)
    expect(Object.keys(INSTRUMENT_CATALOG)).toHaveLength(39)
  })

  it('keeps default synthwave CAST_POOLS free of genre-tagged disco/space-prog profiles', () => {
    const allDefaultCast = new Set<string>([
      ...CAST_POOLS.bass,
      ...CAST_POOLS.chords,
      ...CAST_POOLS.arp,
      ...CAST_POOLS.lead,
    ])
    for (const name of WAVE_A_PROFILES) {
      expect(allDefaultCast.has(name)).toBe(false)
    }
  })
})
