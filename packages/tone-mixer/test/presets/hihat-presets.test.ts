import { describe, expect, it } from 'vite-plus/test'

import {
  hihatClosed,
  hihatOpen,
  hihatPedal,
} from '../../src/presets/drums/hihats/index.js'
import type { InstrumentPreset } from '../../src/presets/types.js'
import { validatePreset } from '../../src/presets/validation.js'

const ALL_HIHATS: InstrumentPreset[] = [hihatClosed, hihatOpen, hihatPedal]

describe('hihat preset catalog', () => {
  it('exports exactly 3 hihat presets', () => {
    expect(ALL_HIHATS).toHaveLength(3)
  })

  it('contains no duplicate preset IDs', () => {
    const ids = ALL_HIHATS.map((p) => p.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  describe.each(ALL_HIHATS.map((preset) => ({ id: preset.id, preset })))(
    '$id',
    ({ preset }) => {
      it('passes validatePreset without errors', () => {
        const result = validatePreset(preset)

        expect(result.valid).toBe(true)
        expect(result.errors).toEqual([])
      })

      it('uses MetalSynth engine', () => {
        expect(preset.engine).toBe('MetalSynth')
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
})
