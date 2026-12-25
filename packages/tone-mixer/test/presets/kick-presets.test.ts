import { describe, expect, it } from 'vite-plus/test'

import {
  kickClick,
  kickFm,
  kickGate,
  kickLinn,
  kickMiami,
  kickSub,
} from '../../src/presets/drums/kicks/index.js'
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

describe('kick preset catalog', () => {
  it('exports exactly 6 kick presets', () => {
    expect(ALL_KICKS).toHaveLength(6)
  })

  it('contains no duplicate preset IDs', () => {
    const ids = ALL_KICKS.map((p) => p.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  describe.each(ALL_KICKS.map((preset) => ({ id: preset.id, preset })))(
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

      it('is marked as a sidechain source', () => {
        expect(preset.mix.sidechain?.isSource).toBe(true)
      })

      it('includes at least one macro mapping', () => {
        expect(preset.macros?.length).toBeGreaterThanOrEqual(1)
      })

      it('has category set to drums', () => {
        expect(preset.category).toBe('drums')
      })
    }
  )
})
