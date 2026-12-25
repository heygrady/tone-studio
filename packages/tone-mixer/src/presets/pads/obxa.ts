import type { InstrumentPreset } from '../types.js'

/**
 * Classic Oberheim pad with warm sawtooth and moderate resonance.
 *
 * Engine: PolySynth — polyphonic with 6-voice cap for harmonic chords.
 * Role: Harmonic warmth layer. Space effects via sends, no chain inserts.
 */
export const padObxa: InstrumentPreset = {
  id: 'pads.obxa.classic',
  name: 'OBXa Pad',
  category: 'pads',
  engine: 'PolySynth',
  options: {
    oscillator: {
      type: 'sawtooth',
    },
    filter: {
      type: 'lowpass',
      frequency: 2000,
      Q: 3,
      rolloff: -12,
    },
    envelope: {
      attack: 0.3,
      decay: 0.5,
      sustain: 0.7,
      release: 1.5,
    },
    filterEnvelope: {
      attack: 0.4,
      decay: 0.4,
      sustain: 0.5,
      release: 1.0,
      baseFrequency: 350,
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
      reverb: 0.35,
      chorus: 0.25,
    },
  },
  macros: [
    {
      macro: 'timbre',
      path: 'options.filter.frequency',
      min: 300,
      max: 4500,
      taper: 'exponential',
    },
    {
      macro: 'color',
      path: 'options.filter.Q',
      min: 1,
      max: 8,
      taper: 'linear',
    },
    {
      macro: 'space',
      path: 'mix.defaultSends.reverb',
      min: 0.1,
      max: 0.6,
      taper: 'linear',
    },
  ],
  tags: ['warm', 'analog', 'oberheim', 'obxa', 'classic'],
  description:
    'Classic Oberheim pad with warm sawtooth, moderate resonance, and reverb/chorus sends.',
}
