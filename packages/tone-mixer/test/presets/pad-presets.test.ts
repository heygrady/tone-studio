import { describe, expect, it } from 'vite-plus/test'
import { getInstrumentOptions } from '../../src/presets/mappers.js'
import {
  padAlpha,
  padChoir,
  padDark,
  padDreamy,
  padDrone,
  padDx7ep,
  padGated,
  padGlass,
  padIce,
  padJpx8,
  padJuno,
  padLofi,
  padObxa,
  padOutrun,
  padPluck,
  padPoly800,
  padPulsefilter,
  padPumper,
  padRain,
  padSh101,
  padSpace,
  padStabs,
  padSwell,
  padTape,
  padTitan,
  padTremolo,
  padVangelis,
  padVocal,
} from '../../src/presets/pads/index.js'
import type { InstrumentPreset } from '../../src/presets/types.js'
import { validatePreset } from '../../src/presets/validation.js'

const ALL_PADS: InstrumentPreset[] = [
  padJuno,
  padDreamy,
  padSpace,
  padVangelis,
  padRain,
  padIce,
  padGlass,
  padDark,
  padVocal,
  padChoir,
  padDrone,
  padAlpha,
  padOutrun,
  padTremolo,
  padGated,
  padPumper,
  padSwell,
  padPulsefilter,
  padJpx8,
  padObxa,
  padSh101,
  padPoly800,
  padDx7ep,
  padTape,
  padLofi,
  padPluck,
  padStabs,
  padTitan,
]

describe('pad preset catalog', () => {
  it('exports exactly 28 pad presets', () => {
    expect(ALL_PADS).toHaveLength(28)
  })

  it('contains no duplicate preset IDs', () => {
    const ids = ALL_PADS.map((p) => p.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  describe.each(ALL_PADS.map((preset) => ({ id: preset.id, preset })))(
    '$id',
    ({ preset }) => {
      it('passes validatePreset without errors', () => {
        const result = validatePreset(preset)

        expect(result.valid).toBe(true)
        expect(result.errors).toEqual([])
      })

      it('uses PolySynth engine', () => {
        expect(preset.engine).toBe('PolySynth')
      })

      it('declares polyphonic voice architecture', () => {
        expect(preset.voiceArchitecture.mode).toBe('polyphonic')
      })

      it('has voice cap at or below 8 for browser safety', () => {
        const va = preset.voiceArchitecture
        const maxVoices = va.mode === 'polyphonic' ? va.maxVoices : 0

        expect(maxVoices).toBeGreaterThan(0)
        expect(maxVoices).toBeLessThanOrEqual(8)
      })

      it('has conservative mix volume (-6 dB or lower)', () => {
        expect(preset.mix.volume).toBeLessThanOrEqual(-6)
      })

      it('has category set to pads', () => {
        expect(preset.category).toBe('pads')
      })

      it('includes at least two macro mappings', () => {
        expect(preset.macros?.length).toBeGreaterThanOrEqual(2)
      })

      it('has no chain inserts unless lofi bitcrusher exception', () => {
        if (preset.id === 'pads.lofi.grit') {
          expect(preset.chain).toEqual([
            { type: 'bitcrusher', options: { bits: 8 } },
          ])
        } else {
          expect(preset.chain ?? []).toEqual([])
        }
      })

      it('uses sends for space effects', () => {
        expect(preset.mix.defaultSends?.reverb).toBeGreaterThan(0)
      })
    }
  )

  describe.each(
    ALL_PADS.map((preset) => ({
      id: preset.id,
      preset,
      expectedVoices:
        preset.voiceArchitecture.mode === 'polyphonic'
          ? preset.voiceArchitecture.maxVoices
          : undefined,
    }))
  )('$id mapper polyphony', ({ preset, expectedVoices }) => {
    it('injects correct maxPolyphony from voice architecture', () => {
      const options = getInstrumentOptions(preset)

      expect(options.maxPolyphony).toBe(expectedVoices)
    })
  })

  describe.each(
    ALL_PADS.map((preset) => {
      const sends = preset.mix.defaultSends ?? {}
      const activeSendKeys = Object.entries(sends)
        .filter(([, level]) => level > 0)
        .map(([key]) => key)
        .sort()
      return { id: preset.id, preset, activeSendKeys }
    })
  )('$id send discipline', ({ preset, activeSendKeys }) => {
    it('uses expected sends', () => {
      expect(activeSendKeys.length).toBeGreaterThan(0)

      for (const key of activeSendKeys) {
        expect(
          (preset.mix.defaultSends as Record<string, number>)?.[key]
        ).toBeGreaterThan(0)
      }
    })
  })

  describe.each(
    ALL_PADS.filter((preset) =>
      preset.macros?.some((m) => m.macro === 'timbre')
    ).map((preset) => ({
      id: preset.id,
      timbreMacro: preset.macros?.find((m) => m.macro === 'timbre'),
    }))
  )('$id macro taper', ({ timbreMacro }) => {
    it('timbre macro uses exponential taper', () => {
      expect(timbreMacro?.taper).toBe('exponential')
    })
  })
})
