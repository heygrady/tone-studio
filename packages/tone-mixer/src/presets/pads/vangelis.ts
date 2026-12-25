import type { InstrumentPreset } from '../types.js'

/**
 * CS-80 inspired brass swell pad with warm sawtooth and slow attack.
 *
 * Engine: PolySynth — polyphonic with 6-voice cap for harmonic chords.
 * Role: Harmonic brass layer. Space effects via sends, no chain inserts.
 */
export const padVangelis: InstrumentPreset = {
  id: 'pads.vangelis.brass',
  name: 'Vangelis Pad',
  category: 'pads',
  engine: 'PolySynth',
  options: {
    oscillator: {
      type: 'sawtooth',
    },
    filter: {
      type: 'lowpass',
      frequency: 2500,
      Q: 2,
      rolloff: -12,
    },
    envelope: {
      attack: 0.5,
      decay: 0.5,
      sustain: 0.7,
      release: 1.2,
    },
    filterEnvelope: {
      attack: 0.5,
      decay: 0.4,
      sustain: 0.5,
      release: 1.0,
      baseFrequency: 400,
      octaves: 2.5,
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
      chorus: 0.25,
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
      macro: 'expression',
      path: 'options.envelope.attack',
      min: 0.1,
      max: 1.0,
      taper: 'linear',
    },
    {
      macro: 'space',
      path: 'mix.defaultSends.reverb',
      min: 0.1,
      max: 0.7,
      taper: 'linear',
    },
  ],
  tags: ['warm', 'analog', 'brass', 'vangelis', 'swell'],
  description:
    'CS-80 inspired brass swell pad with warm sawtooth, slow attack, and reverb/chorus sends.',
}
