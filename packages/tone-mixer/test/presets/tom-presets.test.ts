import { describe, expect, it } from 'vite-plus/test'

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

const ALL_TOMS: InstrumentPreset[] = [
  tomSimmons,
  tomLaser,
  tomRack,
  tomRoto,
  tomFloor,
  tomThunder,
]

describe('tom preset catalog', () => {
  it('exports exactly 6 tom presets', () => {
    expect(ALL_TOMS).toHaveLength(6)
  })

  it('contains no duplicate preset IDs', () => {
    const ids = ALL_TOMS.map((p) => p.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  describe.each(ALL_TOMS.map((preset) => ({ id: preset.id, preset })))(
    '$id',
    ({ preset }) => {
      it('passes validatePreset without errors', () => {
        const result = validatePreset(preset)

        expect(result.valid).toBe(true)
        expect(result.errors).toEqual([])
      })

      it('uses MembraneSynth engine', () => {
        expect(preset.engine).toBe('MembraneSynth')
      })

      it('declares monophonic voice architecture', () => {
        expect(preset.voiceArchitecture.mode).toBe('monophonic')
      })

      it('includes at least one macro mapping', () => {
        expect(preset.macros?.length).toBeGreaterThanOrEqual(1)
      })

      it('has category set to drums', () => {
        expect(preset.category).toBe('drums')
      })

      it('does not declare sidechain metadata', () => {
        expect(preset.mix.sidechain).toBeUndefined()
      })

      it('uses a percussive envelope with zero sustain', () => {
        const envelope = preset.options?.envelope as
          | { sustain?: number }
          | undefined
        expect(envelope?.sustain).toBe(0)
      })
    }
  )

  describe('stereo pan placement', () => {
    it('pans high-register toms left', () => {
      expect(tomSimmons.mix.pan).toBeLessThan(0)
      expect(tomLaser.mix.pan).toBeLessThan(0)
    })

    it('centers mid-register rack tom', () => {
      expect(tomRack.mix.pan).toBe(0)
    })

    it('pans low-register toms right', () => {
      expect(tomFloor.mix.pan).toBeGreaterThan(0)
      expect(tomThunder.mix.pan).toBeGreaterThan(0)
    })

    it('places thunder as the widest right-panned tom', () => {
      const thunderPan = tomThunder.mix.pan ?? 0
      const floorPan = tomFloor.mix.pan ?? 0
      expect(thunderPan).toBeGreaterThanOrEqual(floorPan)
    })
  })
})
