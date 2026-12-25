import { describe, expect, it } from 'vite-plus/test'

import {
  PRESET_PAN_RANGE,
  PRESET_POLYPHONY_RANGE,
  PRESET_SEND_RANGE,
  PRESET_VOLUME_RANGE,
} from '../../src/presets/constants.js'
import { kickMiami } from '../../src/presets/drums/kicks/miami.js'
import { validatePreset } from '../../src/presets/validation.js'

describe('preset schema validation', () => {
  it('rejects non-object input at the validation boundary', () => {
    const result = validatePreset('not-a-preset')

    expect(result.valid).toBe(false)
    expect(result.errors).toEqual(['Preset must be an object'])
    expect(result.normalizedPreset).toBeNull()
  })

  it('accepts the reference miami kick preset', () => {
    const result = validatePreset(kickMiami)

    expect(result.valid).toBe(true)
    expect(result.errors).toEqual([])
    expect(result.normalizedPreset?.id).toBe('drums.kick.miami')
  })

  it('rejects presets with missing required fields', () => {
    const incomplete = {
      name: 'Broken Preset',
    }

    const result = validatePreset(incomplete)

    expect(result.valid).toBe(false)
    expect(result.errors).toContain('Missing required field: id')
    expect(result.errors).toContain('Missing required field: category')
    expect(result.errors).toContain('Missing required field: mix')
    expect(result.normalizedPreset).toBeNull()
  })

  it('clamps out-of-range numeric fields and emits warnings', () => {
    const outOfRange = {
      ...kickMiami,
      id: 'drums.kick.boundary-check',
      engine: 'PolySynth',
      mix: {
        ...kickMiami.mix,
        volume: 50,
        pan: -2,
        defaultSends: {
          reverb: -1,
          chorus: 2,
          delay: 0.5,
        },
      },
      voiceArchitecture: {
        mode: 'polyphonic',
        maxVoices: 64,
      },
    }

    const result = validatePreset(outOfRange)

    expect(result.valid).toBe(true)
    expect(result.errors).toEqual([])
    expect(result.warnings.length).toBeGreaterThan(0)
    expect(result.normalizedPreset?.mix.volume).toBe(PRESET_VOLUME_RANGE.max)
    expect(result.normalizedPreset?.mix.pan).toBe(PRESET_PAN_RANGE.min)
    expect(result.normalizedPreset?.mix.defaultSends?.reverb).toBe(
      PRESET_SEND_RANGE.min
    )
    expect(result.normalizedPreset?.mix.defaultSends?.chorus).toBe(
      PRESET_SEND_RANGE.max
    )
    expect(result.normalizedPreset?.voiceArchitecture.mode).toBe('polyphonic')

    if (result.normalizedPreset?.voiceArchitecture.mode === 'polyphonic') {
      expect(result.normalizedPreset.voiceArchitecture.maxVoices).toBe(
        PRESET_POLYPHONY_RANGE.max
      )
    }
  })

  it('rejects incompatible engine and voice architecture combinations', () => {
    const incompatible = {
      ...kickMiami,
      id: 'drums.kick.invalid-poly-mode',
      voiceArchitecture: {
        mode: 'polyphonic',
        maxVoices: 4,
      },
    }

    const result = validatePreset(incompatible)

    expect(result.valid).toBe(false)
    expect(result.errors).toContain(
      'MembraneSynth does not support polyphonic voice architecture'
    )
    expect(result.normalizedPreset).toBeNull()
  })

  it('rejects portamento when engine does not support monophonic glide', () => {
    const incompatiblePortamento = {
      ...kickMiami,
      id: 'drums.kick.invalid-portamento',
      voiceArchitecture: {
        mode: 'monophonic',
        portamento: 0.12,
      },
    }

    const result = validatePreset(incompatiblePortamento)

    expect(result.valid).toBe(false)
    expect(result.errors).toContain(
      'MembraneSynth does not support portamento in monophonic mode'
    )
    expect(result.normalizedPreset).toBeNull()
  })

  it('rejects non-integer maxVoices for polyphonic presets', () => {
    const nonIntegerPolyphony = {
      ...kickMiami,
      id: 'pads.poly.non-integer',
      engine: 'PolySynth',
      voiceArchitecture: {
        mode: 'polyphonic',
        maxVoices: 3.5,
      },
    }

    const result = validatePreset(nonIntegerPolyphony)

    expect(result.valid).toBe(false)
    expect(result.errors).toContain(
      'voiceArchitecture.maxVoices must be an integer in polyphonic mode'
    )
    expect(result.normalizedPreset).toBeNull()
  })
})
