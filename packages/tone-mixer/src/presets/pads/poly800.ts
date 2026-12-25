import type { InstrumentPreset } from '../types.js'

/**
 * Digital character pad with square oscillator emulating the Korg Poly-800.
 *
 * Engine: PolySynth — polyphonic with 4-voice cap for thin digital character.
 * Role: Motion/atmosphere layer. Space effects via sends, no chain inserts.
 */
export const padPoly800: InstrumentPreset = {
  id: 'pads.poly800.digital',
  name: 'Poly-800 Pad',
  category: 'pads',
  engine: 'PolySynth',
  options: {
    oscillator: {
      type: 'square',
    },
    filter: {
      type: 'lowpass',
      frequency: 1800,
      Q: 2,
      rolloff: -12,
    },
    envelope: {
      attack: 0.2,
      decay: 0.4,
      sustain: 0.5,
      release: 1.0,
    },
    filterEnvelope: {
      attack: 0.25,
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
      reverb: 0.3,
      chorus: 0.1,
    },
  },
  macros: [
    {
      macro: 'timbre',
      path: 'options.filter.frequency',
      min: 300,
      max: 3500,
      taper: 'exponential',
    },
    {
      macro: 'decay',
      path: 'options.envelope.release',
      min: 0.3,
      max: 2.0,
      taper: 'linear',
    },
  ],
  tags: ['digital', 'lofi', 'poly800', 'korg', 'thin'],
  description:
    'Digital character pad with square oscillator emulating the Korg Poly-800 thin aesthetic.',
}
