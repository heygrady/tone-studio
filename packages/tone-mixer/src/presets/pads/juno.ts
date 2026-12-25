import type { InstrumentPreset } from '../types.js'

/**
 * Warm Juno-style pad with lush sawtooth and slow envelope.
 *
 * Engine: PolySynth — polyphonic with 6-voice cap for harmonic chords.
 * Role: Harmonic warmth layer. Space effects via sends, no chain inserts.
 */
export const padJuno: InstrumentPreset = {
  id: 'pads.juno.warm',
  name: 'Juno Pad',
  category: 'pads',
  engine: 'PolySynth',
  options: {
    oscillator: {
      type: 'sawtooth',
    },
    filter: {
      type: 'lowpass',
      frequency: 2000,
      rolloff: -12,
    },
    envelope: {
      attack: 0.3,
      decay: 0.5,
      sustain: 0.7,
      release: 1.5,
    },
    filterEnvelope: {
      attack: 0.3,
      decay: 0.4,
      sustain: 0.5,
      release: 1.0,
      baseFrequency: 400,
      octaves: 2,
    },
  },
  voiceArchitecture: {
    mode: 'polyphonic',
    maxVoices: 6,
  },
  mix: {
    volume: -8,
    defaultSends: {
      reverb: 0.4,
      chorus: 0.3,
    },
  },
  macros: [
    {
      macro: 'timbre',
      path: 'options.filter.frequency',
      min: 400,
      max: 5000,
      taper: 'exponential',
    },
    {
      macro: 'space',
      path: 'mix.defaultSends.reverb',
      min: 0.1,
      max: 0.7,
    },
    {
      macro: 'decay',
      path: 'options.envelope.release',
      min: 0.5,
      max: 3.0,
      taper: 'logarithmic',
    },
  ],
  tags: ['warm', 'analog', 'juno'],
  description:
    'Warm Juno-style pad with sawtooth oscillator and lush reverb/chorus sends.',
}
