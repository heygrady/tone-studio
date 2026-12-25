import { describe, expect, it } from 'vite-plus/test'

import { getInstrumentOptions } from '../../src/presets/mappers.js'
import type { InstrumentPreset } from '../../src/presets/types.js'

describe('presets/mappers - getInstrumentOptions', () => {
  it('maps polyphonic voice architecture to maxPolyphony', () => {
    const preset: InstrumentPreset = {
      id: 'pads.poly.reference',
      name: 'Poly Reference',
      category: 'pads',
      engine: 'PolySynth',
      options: {
        oscillator: {
          type: 'sawtooth',
        },
      },
      voiceArchitecture: {
        mode: 'polyphonic',
        maxVoices: 6,
      },
      mix: {
        volume: -12,
      },
    }

    const options = getInstrumentOptions(preset)

    expect(options).toEqual({
      oscillator: {
        type: 'sawtooth',
      },
      maxPolyphony: 6,
    })
  })

  it('maps portamento for engines that support monophonic glide', () => {
    const preset: InstrumentPreset = {
      id: 'bass.mono.glide',
      name: 'Mono Glide',
      category: 'bass',
      engine: 'MonoSynth',
      options: {
        oscillator: {
          type: 'square',
        },
      },
      voiceArchitecture: {
        mode: 'monophonic',
        portamento: 0.08,
      },
      mix: {
        volume: -8,
      },
    }

    const options = getInstrumentOptions(preset)

    expect(options).toEqual({
      oscillator: {
        type: 'square',
      },
      portamento: 0.08,
    })
  })

  it('throws when a non-poly engine declares polyphonic voice architecture', () => {
    const preset: InstrumentPreset = {
      id: 'drums.kick.invalid-poly',
      name: 'Invalid Poly Kick',
      category: 'drums',
      engine: 'MembraneSynth',
      options: {
        pitchDecay: 0.08,
      },
      voiceArchitecture: {
        mode: 'polyphonic',
        maxVoices: 4,
      },
      mix: {
        volume: -6,
      },
    }

    expect(() => getInstrumentOptions(preset)).toThrow(
      'Preset drums.kick.invalid-poly declares polyphonic voice architecture, but MembraneSynth does not support polyphonic mode'
    )
  })

  it('throws when an engine without glide support declares portamento', () => {
    const preset: InstrumentPreset = {
      id: 'drums.kick.invalid-glide',
      name: 'Invalid Glide Kick',
      category: 'drums',
      engine: 'MembraneSynth',
      options: {
        pitchDecay: 0.08,
      },
      voiceArchitecture: {
        mode: 'monophonic',
        portamento: 0.05,
      },
      mix: {
        volume: -6,
      },
    }

    expect(() => getInstrumentOptions(preset)).toThrow(
      'Preset drums.kick.invalid-glide declares portamento, but MembraneSynth does not support portamento'
    )
  })

  it('returns an immutable deep clone of preset options', () => {
    const preset: InstrumentPreset = {
      id: 'leads.fm.clone-check',
      name: 'Clone Check',
      category: 'leads',
      engine: 'FMSynth',
      options: {
        envelope: {
          attack: 0.01,
          release: 0.2,
        },
      },
      voiceArchitecture: {
        mode: 'monophonic',
      },
      mix: {
        volume: -10,
      },
    }

    const options = getInstrumentOptions(preset)

    const originalEnvelope = preset.options.envelope as { attack: number }
    const mappedEnvelope = options.envelope as { attack: number }

    originalEnvelope.attack = 0.5

    expect(mappedEnvelope).not.toBe(originalEnvelope)
    expect(mappedEnvelope.attack).toBe(0.01)
    expect(Object.isFrozen(options)).toBe(true)
    expect(Object.isFrozen(mappedEnvelope)).toBe(true)
  })
})
