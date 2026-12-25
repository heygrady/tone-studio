import type { InstrumentPreset } from '../types.js'

/**
 * Warm vintage tape pad with muffled sawtooth for lo-fi tape saturation warmth.
 *
 * Engine: PolySynth — polyphonic with 4-voice cap for atmosphere.
 * Role: Atmosphere texture layer. Space effects via sends, no chain inserts.
 */
export const padTape: InstrumentPreset = {
  id: 'pads.tape.warm',
  name: 'Tape Pad',
  category: 'pads',
  engine: 'PolySynth',
  options: {
    oscillator: {
      type: 'sawtooth',
    },
    filter: {
      type: 'lowpass',
      frequency: 1200,
      Q: 1,
      rolloff: -12,
    },
    envelope: {
      attack: 0.3,
      decay: 0.5,
      sustain: 0.6,
      release: 1.5,
    },
    filterEnvelope: {
      attack: 0.3,
      decay: 0.4,
      sustain: 0.4,
      release: 1.2,
      baseFrequency: 200,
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
      min: 200,
      max: 3000,
      taper: 'exponential',
    },
    {
      macro: 'color',
      path: 'options.filter.Q',
      min: 0.5,
      max: 4,
      taper: 'linear',
    },
  ],
  tags: ['tape', 'warm', 'vintage', 'lofi'],
  description:
    'Warm vintage tape pad with low-pass filtered sawtooth for muffled tape saturation warmth.',
}
