import type { InstrumentPreset } from '../types.js'

/**
 * Cold crystalline pad with sine oscillator and high reverb.
 *
 * Engine: PolySynth — polyphonic with 4-voice cap for atmosphere.
 * Role: Ambient frozen atmosphere. Space effects via sends, no chain inserts.
 */
export const padIce: InstrumentPreset = {
  id: 'pads.ice.crystal',
  name: 'Ice Pad',
  category: 'pads',
  engine: 'PolySynth',
  options: {
    oscillator: {
      type: 'sine',
    },
    filter: {
      type: 'lowpass',
      frequency: 3000,
      Q: 1,
      rolloff: -12,
    },
    envelope: {
      attack: 0.3,
      decay: 0.4,
      sustain: 0.5,
      release: 2.5,
    },
    filterEnvelope: {
      attack: 0.3,
      decay: 0.4,
      sustain: 0.4,
      release: 2.0,
      baseFrequency: 400,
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
      reverb: 0.55,
      chorus: 0.15,
      delay: 0.2,
    },
  },
  macros: [
    {
      macro: 'timbre',
      path: 'options.filter.frequency',
      min: 500,
      max: 5000,
      taper: 'exponential',
    },
    {
      macro: 'color',
      path: 'options.filter.Q',
      min: 0.5,
      max: 6,
      taper: 'linear',
    },
    {
      macro: 'space',
      path: 'mix.defaultSends.reverb',
      min: 0.2,
      max: 0.9,
      taper: 'linear',
    },
  ],
  tags: ['cold', 'crystalline', 'ice', 'ethereal'],
  description:
    'Cold crystalline pad with sine oscillator, high reverb, and chorus/delay sends for frozen atmosphere.',
}
