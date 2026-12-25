import { describe, expect, it } from 'vite-plus/test'

import {
  bassAcid,
  bassClick,
  bassDrone,
  bassDx,
  bassJuno,
  bassMoog,
  bassPluck,
  bassReese,
  bassSlap,
  bassSub,
  bassSync,
  bassWub,
} from '../../src/presets/bass/index.js'
import { getInstrumentOptions } from '../../src/presets/mappers.js'
import type { InstrumentPreset } from '../../src/presets/types.js'
import { validatePreset } from '../../src/presets/validation.js'

const ALL_BASS: InstrumentPreset[] = [
  bassSub,
  bassAcid,
  bassJuno,
  bassMoog,
  bassDrone,
  bassReese,
  bassDx,
  bassWub,
  bassPluck,
  bassSync,
  bassClick,
  bassSlap,
]

describe('bass preset catalog', () => {
  it('exports exactly 12 bass presets', () => {
    expect(ALL_BASS).toHaveLength(12)
  })

  it('contains no duplicate preset IDs', () => {
    const ids = ALL_BASS.map((p) => p.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  describe.each(ALL_BASS.map((preset) => ({ id: preset.id, preset })))(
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

      it('is marked as a sidechain target', () => {
        expect(preset.mix.sidechain?.isTarget).toBe(true)
      })

      it('has conservative mix volume (-6 dB or lower)', () => {
        expect(preset.mix.volume).toBeLessThanOrEqual(-6)
      })

      it('has category set to bass', () => {
        expect(preset.category).toBe('bass')
      })

      it('includes at least two macro mappings', () => {
        expect(preset.macros?.length).toBeGreaterThanOrEqual(2)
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
    ALL_BASS.map((preset) => ({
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

  describe('acid bass chain insert', () => {
    it('includes a distortion insert in the chain', () => {
      expect(bassAcid.chain).toHaveLength(1)
      expect(bassAcid.chain?.[0]?.type).toBe('distortion')
    })
  })

  describe('send discipline', () => {
    it('acid bass uses delay send for space effect', () => {
      expect(bassAcid.mix.defaultSends?.delay).toBeGreaterThan(0)
    })

    it('juno bass uses chorus send for space effect', () => {
      expect(bassJuno.mix.defaultSends?.chorus).toBeGreaterThan(0)
    })

    it('sub bass has no sends (dry foundation)', () => {
      expect(bassSub.mix.defaultSends).toBeUndefined()
    })

    it('drone bass uses reverb send for ambient space', () => {
      expect(bassDrone.mix.defaultSends?.reverb).toBeGreaterThan(0)
    })

    it('reese bass uses chorus send for width', () => {
      expect(bassReese.mix.defaultSends?.chorus).toBeGreaterThan(0)
    })

    it('moog bass has no sends (dry character)', () => {
      expect(bassMoog.mix.defaultSends).toBeUndefined()
    })
  })

  describe('reese fatsawtooth synthesis', () => {
    it('uses fatsawtooth oscillator with multi-voice spread', () => {
      const osc = bassReese.options.oscillator as {
        type: string
        count: number
        spread: number
      }

      expect(osc.type).toBe('fatsawtooth')
      expect(osc.count).toBeGreaterThanOrEqual(2)
      expect(osc.spread).toBeGreaterThan(0)
    })
  })

  describe('drone ambient character', () => {
    it('has lower volume than other bass presets for background role', () => {
      expect(bassDrone.mix.volume).toBeLessThan(bassMoog.mix.volume)
    })
  })

  describe('engine assignment', () => {
    it('dx bass uses FMSynth engine', () => {
      expect(bassDx.engine).toBe('FMSynth')
    })

    it('all non-FM bass presets use MonoSynth engine', () => {
      const monoPresets = ALL_BASS.filter((p) => p !== bassDx)

      expect(monoPresets.every((p) => p.engine === 'MonoSynth')).toBe(true)
    })
  })

  describe('dx FM synthesis', () => {
    it('uses integer harmonicity for musical FM ratios', () => {
      const harmonicity = (bassDx.options as { harmonicity: number })
        .harmonicity

      expect(Number.isInteger(harmonicity)).toBe(true)
    })

    it('targets modulationIndex for timbre macro', () => {
      const timbreMacro = bassDx.macros?.find((m) => m.macro === 'timbre')

      expect(timbreMacro?.path).toBe('options.modulationIndex')
    })
  })

  describe('wub wobble bass', () => {
    it('includes a distortion insert in the chain', () => {
      expect(bassWub.chain).toHaveLength(1)
      expect(bassWub.chain?.[0]?.type).toBe('distortion')
    })

    it('has wide timbre macro range for LFO headroom', () => {
      const timbreMacro = bassWub.macros?.find((m) => m.macro === 'timbre')

      expect(timbreMacro?.min).toBeLessThanOrEqual(100)
      expect(timbreMacro?.max).toBeGreaterThanOrEqual(3000)
    })
  })

  describe('pluck percussive envelope', () => {
    it('uses triangle oscillator for clean fundamental', () => {
      const osc = bassPluck.options.oscillator as { type: string }

      expect(osc.type).toBe('triangle')
    })

    it('has fast attack for percussive transient', () => {
      const envelope = bassPluck.options.envelope as { attack: number }

      expect(envelope.attack).toBeLessThan(0.005)
    })
  })

  describe('percussive bass transients', () => {
    it('sync bass has fast attack for transient response', () => {
      const envelope = bassSync.options.envelope as { attack: number }

      expect(envelope.attack).toBeLessThan(0.005)
    })

    it('click bass has fast attack for transient response', () => {
      const envelope = bassClick.options.envelope as { attack: number }

      expect(envelope.attack).toBeLessThan(0.005)
    })

    it('slap bass has fast attack for transient response', () => {
      const envelope = bassSlap.options.envelope as { attack: number }

      expect(envelope.attack).toBeLessThan(0.005)
    })
  })

  describe('sync bass distortion chain', () => {
    it('includes a distortion insert in the chain', () => {
      expect(bassSync.chain).toHaveLength(1)
      expect(bassSync.chain?.[0]?.type).toBe('distortion')
    })

    it('tension macro targets chain distortion amount', () => {
      const tensionMacro = bassSync.macros?.find((m) => m.macro === 'tension')

      expect(tensionMacro?.path).toBe('chain.0.options.distortion')
    })
  })

  describe('slap bass articulation', () => {
    it('uses expression macro on envelope release for muting control', () => {
      const expressionMacro = bassSlap.macros?.find(
        (m) => m.macro === 'expression'
      )

      expect(expressionMacro?.path).toBe('options.envelope.release')
    })
  })
})
