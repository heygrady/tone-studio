import type { InstrumentPreset } from '../types.js'

/**
 * Aggressive supersaw pad with wide detuning for retro-futuristic character.
 *
 * Engine: PolySynth — polyphonic with 6-voice cap for harmonic density.
 * Role: Harmonic driving layer. Space effects via sends, no chain inserts.
 */
export const padOutrun: InstrumentPreset = {
  id: 'pads.outrun.supersaw',
  name: 'Outrun Pad',
  category: 'pads',
  engine: 'PolySynth',
  options: {
    oscillator: {
      type: 'fatsawtooth',
      count: 3,
      spread: 25,
    },
    filter: {
      type: 'lowpass',
      frequency: 3000,
      Q: 2,
      rolloff: -12,
    },
    envelope: {
      attack: 0.05,
      decay: 0.4,
      sustain: 0.7,
      release: 1.0,
    },
    filterEnvelope: {
      attack: 0.1,
      decay: 0.3,
      sustain: 0.5,
      release: 0.8,
      baseFrequency: 500,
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
      reverb: 0.35,
      chorus: 0.15,
      delay: 0.15,
    },
  },
  macros: [
    {
      macro: 'timbre',
      path: 'options.filter.frequency',
      min: 500,
      max: 6000,
      taper: 'exponential',
    },
    {
      macro: 'tension',
      path: 'options.oscillator.spread',
      min: 10,
      max: 50,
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
  tags: ['aggressive', 'supersaw', 'outrun', 'retro', 'driving'],
  description:
    'Aggressive supersaw pad with fatsawtooth oscillator, wide detuning, and reverb/chorus/delay sends.',
}
