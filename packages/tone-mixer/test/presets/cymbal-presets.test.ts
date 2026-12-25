import { describe, expect, it } from 'vite-plus/test'

import {
  cymbalCrash,
  cymbalRide,
  cymbalShaker,
} from '../../src/presets/drums/cymbals/index.js'
import type { InstrumentPreset } from '../../src/presets/types.js'
import { validatePreset } from '../../src/presets/validation.js'

const ALL_CYMBALS: InstrumentPreset[] = [cymbalCrash, cymbalRide, cymbalShaker]

describe('cymbal preset catalog', () => {
  it('exports exactly 3 cymbal presets', () => {
    expect(ALL_CYMBALS).toHaveLength(3)
  })

  it('contains no duplicate preset IDs', () => {
    const ids = ALL_CYMBALS.map((p) => p.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  describe.each(ALL_CYMBALS.map((preset) => ({ id: preset.id, preset })))(
    '$id',
    ({ preset }) => {
      it('passes validatePreset without errors', () => {
        const result = validatePreset(preset)

        expect(result.valid).toBe(true)
        expect(result.errors).toEqual([])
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

      it('includes a highpass filter chain insert', () => {
        expect(preset.chain?.length).toBeGreaterThanOrEqual(1)
        expect(preset.chain?.[0]?.type).toBe('filter')
        expect(preset.chain?.[0]?.options?.type).toBe('highpass')
      })

      it('maps color macro to the chain highpass frequency', () => {
        const colorMacro = preset.macros?.find((m) => m.macro === 'color')
        expect(colorMacro?.path).toBe('chain.0.options.frequency')
      })
    }
  )

  describe('engine assignment', () => {
    it('uses MetalSynth for crash', () => {
      expect(cymbalCrash.engine).toBe('MetalSynth')
    })

    it('uses MetalSynth for ride', () => {
      expect(cymbalRide.engine).toBe('MetalSynth')
    })

    it('uses NoiseSynth for shaker', () => {
      expect(cymbalShaker.engine).toBe('NoiseSynth')
    })
  })

  describe('shaker macro axis divergence', () => {
    it('uses tension macro instead of timbre for NoiseSynth shaker', () => {
      const macroNames = cymbalShaker.macros?.map((m) => m.macro) ?? []
      expect(macroNames).toContain('tension')
      expect(macroNames).not.toContain('timbre')
    })

    it('crash and ride use timbre macro for MetalSynth modulationIndex', () => {
      const crashTimbre = cymbalCrash.macros?.find((m) => m.macro === 'timbre')
      const rideTimbre = cymbalRide.macros?.find((m) => m.macro === 'timbre')
      expect(crashTimbre?.path).toBe('options.modulationIndex')
      expect(rideTimbre?.path).toBe('options.modulationIndex')
    })
  })

  describe('stereo placement', () => {
    it('pans crash left and ride right for width', () => {
      expect(cymbalCrash.mix.pan).toBeLessThan(0)
      expect(cymbalRide.mix.pan).toBeGreaterThan(0)
    })
  })
})
