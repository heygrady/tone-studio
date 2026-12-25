import type { InstrumentPreset } from '../types.js'

/**
 * Metallic resonant lead with high-Q filter for sharp "ping" character.
 *
 * Engine: MonoSynth — monophonic, no portamento for precise metallic hits.
 * Role: Cutting lead voice. High resonance creates metallic shimmer.
 */
export const leadSteel: InstrumentPreset = {
  id: 'leads.steel.metallic',
  name: 'Steel Lead',
  category: 'leads',
  engine: 'MonoSynth',
  options: {
    oscillator: {
      type: 'sawtooth',
    },
    filter: {
      type: 'lowpass',
      frequency: 3500,
      rolloff: -12,
      Q: 7,
    },
    envelope: {
      attack: 0.01,
      decay: 0.25,
      sustain: 0.65,
      release: 0.35,
    },
    filterEnvelope: {
      attack: 0.005,
      decay: 0.2,
      sustain: 0.3,
      release: 0.25,
      baseFrequency: 800,
      octaves: 3,
    },
  },
  voiceArchitecture: {
    mode: 'monophonic',
  },
  mix: {
    volume: -4,
    defaultSends: {
      reverb: 0.3,
      delay: 0.2,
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
      macro: 'tension',
      path: 'options.filter.Q',
      min: 2,
      max: 15,
      taper: 'linear',
    },
  ],
  tags: ['lead', 'metallic', 'resonant', 'bright', 'sharp'],
  description:
    'Metallic resonant lead with high-Q filter ping, sharp sawtooth character, and expressive filter macros.',
}
