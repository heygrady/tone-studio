import type { InstrumentPreset } from '../types.js'

/**
 * Massive full-spectrum pad with fatsawtooth layering and all three sends.
 *
 * Engine: PolySynth — polyphonic with 6-voice cap for harmonic density.
 * Role: Harmonic driving layer. Space effects via sends, no chain inserts.
 */
export const padTitan: InstrumentPreset = {
  id: 'pads.titan.massive',
  name: 'Titan Pad',
  category: 'pads',
  engine: 'PolySynth',
  options: {
    oscillator: {
      type: 'fatsawtooth',
      count: 3,
      spread: 30,
    },
    filter: {
      type: 'lowpass',
      frequency: 2500,
      Q: 2,
      rolloff: -12,
    },
    envelope: {
      attack: 0.2,
      decay: 0.5,
      sustain: 0.8,
      release: 2.0,
    },
    filterEnvelope: {
      attack: 0.2,
      decay: 0.4,
      sustain: 0.6,
      release: 1.5,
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
      delay: 0.2,
    },
  },
  macros: [
    {
      macro: 'timbre',
      path: 'options.filter.frequency',
      min: 300,
      max: 5000,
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
      max: 0.7,
      taper: 'linear',
    },
  ],
  tags: ['massive', 'supersaw', 'titan', 'wall', 'epic'],
  description:
    'Massive full-spectrum pad with fatsawtooth layering, wide detuning, and reverb/chorus/delay sends.',
}
