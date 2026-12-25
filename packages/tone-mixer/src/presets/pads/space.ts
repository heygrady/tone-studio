import type { InstrumentPreset } from '../types.js'

/**
 * Ethereal reverb pad with sine oscillator and heavy send reliance.
 *
 * Engine: PolySynth — polyphonic with 4-voice cap for atmosphere.
 * Role: Ambient atmosphere. Space effects via sends, no chain inserts.
 */
export const padSpace: InstrumentPreset = {
  id: 'pads.space.ethereal',
  name: 'Space Pad',
  category: 'pads',
  engine: 'PolySynth',
  options: {
    oscillator: {
      type: 'sine',
    },
    filter: {
      type: 'lowpass',
      frequency: 1500,
      rolloff: -12,
    },
    envelope: {
      attack: 0.4,
      decay: 0.6,
      sustain: 0.5,
      release: 2.5,
    },
    filterEnvelope: {
      attack: 0.4,
      decay: 0.5,
      sustain: 0.3,
      release: 2.0,
      baseFrequency: 200,
      octaves: 2,
    },
  },
  voiceArchitecture: {
    mode: 'polyphonic',
    maxVoices: 4,
  },
  mix: {
    volume: -12,
    defaultSends: {
      reverb: 0.6,
      chorus: 0.2,
      delay: 0.15,
    },
  },
  macros: [
    {
      macro: 'space',
      path: 'mix.defaultSends.reverb',
      min: 0.2,
      max: 0.9,
    },
    {
      macro: 'color',
      path: 'options.filter.frequency',
      min: 300,
      max: 3000,
      taper: 'exponential',
    },
  ],
  tags: ['ethereal', 'ambient', 'reverb'],
  description:
    'Ethereal space pad with sine oscillator and heavy reverb/chorus/delay sends for atmospheric wash.',
}
