import { describe, expect, it } from 'vite-plus/test'

import {
  snareClap,
  snareDry,
  snareGate,
  snareLinn,
  snarePiccolo,
  snareRim,
} from '../../src/presets/drums/snares/index.js'
import type { InstrumentPreset } from '../../src/presets/types.js'
import { validatePreset } from '../../src/presets/validation.js'

const ALL_SNARES: InstrumentPreset[] = [
  snareLinn,
  snareDry,
  snareGate,
  snareClap,
  snareRim,
  snarePiccolo,
]

describe('snare preset catalog', () => {
  it('exports exactly 6 snare presets', () => {
    expect(ALL_SNARES).toHaveLength(6)
  })

  it('contains no duplicate preset IDs', () => {
    const ids = ALL_SNARES.map((p) => p.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  describe.each(ALL_SNARES.map((preset) => ({ id: preset.id, preset })))(
    '$id',
    ({ preset }) => {
      it('passes validatePreset without errors', () => {
        const result = validatePreset(preset)

        expect(result.valid).toBe(true)
        expect(result.errors).toEqual([])
      })

      it('uses NoiseSynth engine', () => {
        expect(preset.engine).toBe('NoiseSynth')
      })

      it('declares monophonic voice architecture', () => {
        expect(preset.voiceArchitecture.mode).toBe('monophonic')
      })

      it('does not declare sidechain metadata', () => {
        expect(preset.mix.sidechain).toBeUndefined()
      })

      it('includes at least one macro mapping', () => {
        expect(preset.macros?.length).toBeGreaterThanOrEqual(1)
      })

      it('has category set to drums', () => {
        expect(preset.category).toBe('drums')
      })

      it('includes a reverb send default', () => {
        expect(preset.mix.defaultSends?.reverb).toBeGreaterThan(0)
      })
    }
  )

  describe('gated-space guidance', () => {
    const gatedPresets = ALL_SNARES.filter((p) =>
      p.tags?.includes('gated-space')
    )

    it('tags at least one snare preset with gated-space', () => {
      expect(gatedPresets.length).toBeGreaterThanOrEqual(1)
    })

    it('gate snare has the highest reverb send for gated-space routing', () => {
      const gateSend = snareGate.mix.defaultSends?.reverb ?? 0
      const maxOtherSend = Math.max(
        ...ALL_SNARES.filter((p) => p !== snareGate).map(
          (p) => p.mix.defaultSends?.reverb ?? 0
        )
      )
      expect(gateSend).toBeGreaterThan(maxOtherSend)
    })
  })

  describe('piccolo chain insert', () => {
    it('includes a highpass filter in the chain', () => {
      const chain = snarePiccolo.chain
      expect(chain).toHaveLength(1)
      const insert = chain?.[0]
      expect(insert?.type).toBe('filter')
      expect(insert?.options?.type).toBe('highpass')
    })

    it('maps the color macro to the chain filter frequency', () => {
      const colorMacro = snarePiccolo.macros?.find((m) => m.macro === 'color')
      expect(colorMacro?.path).toBe('chain.0.options.frequency')
    })
  })
})
