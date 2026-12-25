import { describe, expect, it } from 'vite-plus/test'

import {
  leadAxel,
  leadBells,
  leadChiptune,
  leadCrockett,
  leadFlute,
  leadPlucky,
  leadPulse,
  leadSawstack,
  leadStabs,
  leadSteel,
  leadSync,
  leadTheremin,
} from '../../src/presets/leads/index.js'
import { getInstrumentOptions } from '../../src/presets/mappers.js'
import type { InstrumentPreset } from '../../src/presets/types.js'
import { validatePreset } from '../../src/presets/validation.js'

const ALL_LEADS: InstrumentPreset[] = [
  leadCrockett,
  leadBells,
  leadSync,
  leadAxel,
  leadSteel,
  leadTheremin,
  leadFlute,
  leadPulse,
  leadSawstack,
  leadChiptune,
  leadStabs,
  leadPlucky,
]

describe('lead preset catalog', () => {
  it('exports exactly 12 lead presets', () => {
    expect(ALL_LEADS).toHaveLength(12)
  })

  it('contains no duplicate preset IDs', () => {
    const ids = ALL_LEADS.map((p) => p.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  describe.each(ALL_LEADS.map((preset) => ({ id: preset.id, preset })))(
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

      it('has category set to leads', () => {
        expect(preset.category).toBe('leads')
      })

      it('includes at least two macro mappings', () => {
        expect(preset.macros?.length).toBeGreaterThanOrEqual(2)
      })

      it('includes a timbre macro', () => {
        const macroNames = preset.macros?.map((m) => m.macro) ?? []

        expect(macroNames).toContain('timbre')
      })

      it('has no space effects in the chain', () => {
        const chainTypes = (preset.chain ?? []).map((c) => c.type)

        expect(chainTypes).not.toContain('reverb')
        expect(chainTypes).not.toContain('delay')
        expect(chainTypes).not.toContain('chorus')
      })
    }
  )

  describe.each(
    ALL_LEADS.map((preset) => ({
      id: preset.id,
      preset,
    }))
  )('$id engine', ({ preset }) => {
    it('uses valid lead engine', () => {
      expect(['MonoSynth', 'FMSynth']).toContain(preset.engine)
    })
  })

  describe.each(
    ALL_LEADS.map((preset) => ({
      id: preset.id,
      preset,
      expectedPortamento:
        preset.voiceArchitecture.mode === 'monophonic'
          ? preset.voiceArchitecture.portamento
          : undefined,
    }))
  )('$id portamento', ({ preset, expectedPortamento }) => {
    it('injects correct portamento from voice architecture', () => {
      const options = getInstrumentOptions(preset)

      if (expectedPortamento !== undefined) {
        expect(options.portamento).toBe(expectedPortamento)
      } else {
        expect(options.portamento).toBeUndefined()
      }
    })
  })

  describe.each(
    ALL_LEADS.filter((preset) =>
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

  describe('bells non-timbre macro tapers', () => {
    it('bells expression macro uses logarithmic taper', () => {
      const expression = leadBells.macros?.find((m) => m.macro === 'expression')

      expect(expression?.taper).toBe('logarithmic')
    })

    it('bells decay macro uses logarithmic taper', () => {
      const decay = leadBells.macros?.find((m) => m.macro === 'decay')

      expect(decay?.taper).toBe('logarithmic')
    })
  })

  describe.each(
    ALL_LEADS.map((preset) => {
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

  describe('sync lead chain insert', () => {
    it('includes a distortion insert in the chain', () => {
      expect(leadSync.chain).toHaveLength(1)
      expect(leadSync.chain?.[0]?.type).toBe('distortion')
    })
  })

  describe('sawstack fatsawtooth synthesis', () => {
    it('uses fatsawtooth oscillator with count and spread', () => {
      const osc = leadSawstack.options.oscillator as {
        type: string
        count: number
        spread: number
      }

      expect(osc.type).toBe('fatsawtooth')
      expect(osc.count).toBeGreaterThan(1)
      expect(osc.spread).toBeGreaterThan(0)
    })
  })
})
