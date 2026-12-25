import type { InstrumentPreset } from '../types.js'

/**
 * Lo-fi pad with square oscillator and bitcrusher chain insert for gritty digital character.
 *
 * Engine: PolySynth — polyphonic with 4-voice cap for atmosphere.
 * Role: Atmosphere texture layer. Bitcrusher chain insert for character;
 * space effects via sends.
 */
export const padLofi: InstrumentPreset = {
  id: 'pads.lofi.grit',
  name: 'Lo-Fi Pad',
  category: 'pads',
  engine: 'PolySynth',
  options: {
    oscillator: {
      type: 'square',
    },
    filter: {
      type: 'lowpass',
      frequency: 1500,
      Q: 1,
      rolloff: -12,
    },
    envelope: {
      attack: 0.2,
      decay: 0.4,
      sustain: 0.5,
      release: 1.0,
    },
    filterEnvelope: {
      attack: 0.2,
      decay: 0.3,
      sustain: 0.4,
      release: 0.8,
      baseFrequency: 300,
      octaves: 2,
    },
  },
  voiceArchitecture: {
    mode: 'polyphonic',
    maxVoices: 4,
  },
  mix: {
    volume: -10,
    defaultSends: {
      reverb: 0.25,
      delay: 0.1,
    },
  },
  chain: [{ type: 'bitcrusher', options: { bits: 8 } }],
  macros: [
    {
      macro: 'timbre',
      path: 'options.filter.frequency',
      min: 300,
      max: 3000,
      taper: 'exponential',
    },
    {
      macro: 'tension',
      path: 'chain.0.options.bits',
      min: 4,
      max: 12,
      taper: 'linear',
    },
  ],
  tags: ['lofi', 'bitcrusher', 'gritty', 'digital'],
  description:
    'Lo-fi pad with square oscillator and bitcrusher chain insert for gritty digital degradation.',
}
