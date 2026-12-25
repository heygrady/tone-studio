import { describe, expect, it } from 'vite-plus/test'

import {
  cymbalCrash,
  cymbalRide,
  cymbalShaker,
} from '../../src/presets/drums/cymbals/index.js'
import {
  hihatClosed,
  hihatOpen,
  hihatPedal,
} from '../../src/presets/drums/hihats/index.js'
import {
  kickClick,
  kickFm,
  kickGate,
  kickLinn,
  kickMiami,
  kickSub,
} from '../../src/presets/drums/kicks/index.js'
import { drumKitDefault } from '../../src/presets/drums/kits/index.js'
import {
  snareClap,
  snareDry,
  snareGate,
  snareLinn,
  snarePiccolo,
  snareRim,
} from '../../src/presets/drums/snares/index.js'
import {
  tomFloor,
  tomLaser,
  tomRack,
  tomRoto,
  tomSimmons,
  tomThunder,
} from '../../src/presets/drums/toms/index.js'
import type { InstrumentPreset } from '../../src/presets/types.js'
import { validatePreset } from '../../src/presets/validation.js'

const ALL_KICKS: InstrumentPreset[] = [
  kickMiami,
  kickLinn,
  kickSub,
  kickFm,
  kickClick,
  kickGate,
]

const ALL_SNARES: InstrumentPreset[] = [
  snareLinn,
  snareDry,
  snareGate,
  snareClap,
  snareRim,
  snarePiccolo,
]

const ALL_HIHATS: InstrumentPreset[] = [hihatClosed, hihatOpen, hihatPedal]

const ALL_TOMS: InstrumentPreset[] = [
  tomSimmons,
  tomLaser,
  tomRack,
  tomRoto,
  tomFloor,
  tomThunder,
]

const ALL_CYMBALS: InstrumentPreset[] = [cymbalCrash, cymbalRide, cymbalShaker]

const ALL_DRUM_PRESETS: InstrumentPreset[] = [
  ...ALL_KICKS,
  ...ALL_SNARES,
  ...ALL_HIHATS,
  ...ALL_TOMS,
  ...ALL_CYMBALS,
]

describe('drum preset catalog (cross-family)', () => {
  it('contains exactly 24 drum presets', () => {
    expect(ALL_DRUM_PRESETS).toHaveLength(24)
  })

  it('contains no duplicate preset IDs across all families', () => {
    const ids = ALL_DRUM_PRESETS.map((p) => p.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('has correct family counts (6 kicks, 6 snares, 3 hihats, 6 toms, 3 cymbals)', () => {
    expect(ALL_KICKS).toHaveLength(6)
    expect(ALL_SNARES).toHaveLength(6)
    expect(ALL_HIHATS).toHaveLength(3)
    expect(ALL_TOMS).toHaveLength(6)
    expect(ALL_CYMBALS).toHaveLength(3)
  })

  describe.each(ALL_DRUM_PRESETS.map((preset) => ({ id: preset.id, preset })))(
    '$id',
    ({ preset }) => {
      it('passes validatePreset without errors', () => {
        const result = validatePreset(preset)

        expect(result.valid).toBe(true)
        expect(result.errors).toEqual([])
      })

      it('has category set to drums', () => {
        expect(preset.category).toBe('drums')
      })

      it('declares monophonic voice architecture', () => {
        expect(preset.voiceArchitecture.mode).toBe('monophonic')
      })

      it('includes at least one macro mapping', () => {
        expect(preset.macros?.length).toBeGreaterThanOrEqual(1)
      })

      it('follows drums.family.variant ID convention', () => {
        expect(preset.id).toMatch(/^drums\.[a-z]+\.[a-z]+$/)
      })
    }
  )

  describe('barrel export completeness', () => {
    it('kick barrel exports all 6 kick presets', () => {
      const kickIds = ALL_KICKS.map((p) => p.id)
      expect(kickIds).toEqual(
        expect.arrayContaining([
          'drums.kick.miami',
          'drums.kick.linn',
          'drums.kick.sub',
          'drums.kick.fm',
          'drums.kick.click',
          'drums.kick.gate',
        ])
      )
    })

    it('snare barrel exports all 6 snare presets', () => {
      const snareIds = ALL_SNARES.map((p) => p.id)
      expect(snareIds).toEqual(
        expect.arrayContaining([
          'drums.snare.linn',
          'drums.snare.dry',
          'drums.snare.gate',
          'drums.snare.clap',
          'drums.snare.rim',
          'drums.snare.piccolo',
        ])
      )
    })

    it('hihat barrel exports all 3 hihat presets', () => {
      const hihatIds = ALL_HIHATS.map((p) => p.id)
      expect(hihatIds).toEqual(
        expect.arrayContaining([
          'drums.hihat.closed',
          'drums.hihat.open',
          'drums.hihat.pedal',
        ])
      )
    })

    it('tom barrel exports all 6 tom presets', () => {
      const tomIds = ALL_TOMS.map((p) => p.id)
      expect(tomIds).toEqual(
        expect.arrayContaining([
          'drums.tom.simmons',
          'drums.tom.laser',
          'drums.tom.rack',
          'drums.tom.roto',
          'drums.tom.floor',
          'drums.tom.thunder',
        ])
      )
    })

    it('cymbal barrel exports all 3 cymbal presets', () => {
      const cymbalIds = ALL_CYMBALS.map((p) => p.id)
      expect(cymbalIds).toEqual(
        expect.arrayContaining([
          'drums.cymbal.crash',
          'drums.cymbal.ride',
          'drums.cymbal.shaker',
        ])
      )
    })
  })

  describe('drum kit composition', () => {
    it('default kit has a valid ID', () => {
      expect(drumKitDefault.id).toBe('drums.kit.default')
    })

    it('default kit has a name', () => {
      expect(drumKitDefault.name).toBe('Default Kit')
    })

    it('default kit uses string keys that parse to valid MIDI note numbers', () => {
      const noteKeys = Object.keys(drumKitDefault.pads).map(Number)
      for (const key of noteKeys) {
        expect(Number.isInteger(key)).toBe(true)
        expect(key).toBeGreaterThanOrEqual(0)
        expect(key).toBeLessThanOrEqual(127)
      }
    })

    it('default kit maps at least one pad per family', () => {
      const padIds = new Set(Object.values(drumKitDefault.pads))
      const hasKick = [...padIds].some((id) => id.startsWith('drums.kick.'))
      const hasSnare = [...padIds].some((id) => id.startsWith('drums.snare.'))
      const hasHihat = [...padIds].some((id) => id.startsWith('drums.hihat.'))
      const hasTom = [...padIds].some((id) => id.startsWith('drums.tom.'))
      const hasCymbal = [...padIds].some((id) => id.startsWith('drums.cymbal.'))

      expect(hasKick).toBe(true)
      expect(hasSnare).toBe(true)
      expect(hasHihat).toBe(true)
      expect(hasTom).toBe(true)
      expect(hasCymbal).toBe(true)
    })
  })
})
