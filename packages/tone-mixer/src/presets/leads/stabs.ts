import type { InstrumentPreset } from '../types.js'

/**
 * Percussive stab lead with bright sawtooth and fast decay for cutting rhythmic hits.
 *
 * Engine: MonoSynth — monophonic, no portamento for precise stab attacks.
 * Role: Feature lead voice. Bright filter and fast envelope for transient character.
 */
export const leadStabs: InstrumentPreset = {
  id: 'leads.stabs.sharp',
  name: 'Stabs Lead',
  category: 'leads',
  engine: 'MonoSynth',
  options: {
    oscillator: {
      type: 'sawtooth',
    },
    filter: {
      type: 'lowpass',
      frequency: 5000,
      rolloff: -12,
      Q: 3,
    },
    envelope: {
      attack: 0.001,
      decay: 0.12,
      sustain: 0.08,
      release: 0.1,
    },
    filterEnvelope: {
      attack: 0.001,
      decay: 0.1,
      sustain: 0.15,
      release: 0.1,
      baseFrequency: 1000,
      octaves: 2.5,
    },
  },
  voiceArchitecture: {
    mode: 'monophonic',
  },
  mix: {
    volume: -4,
    defaultSends: {
      reverb: 0.2,
      delay: 0.15,
    },
  },
  macros: [
    {
      macro: 'timbre',
      path: 'options.filter.frequency',
      min: 500,
      max: 8000,
      taper: 'exponential',
    },
    {
      macro: 'decay',
      path: 'options.envelope.decay',
      min: 0.03,
      max: 0.3,
      taper: 'linear',
    },
  ],
  tags: ['lead', 'saw', 'stabs', 'percussive', 'sharp'],
  description:
    'Percussive stab lead with bright sawtooth, fast attack and decay, and filter/decay macros.',
}
