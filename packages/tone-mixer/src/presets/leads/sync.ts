import type { InstrumentPreset } from '../types.js'

/**
 * Hard-edge sync lead with aggressive sawtooth and distortion.
 *
 * Engine: MonoSynth — monophonic, no portamento for sharp aggressive character.
 * Role: Cutting lead voice. Distortion chain insert for harmonic edge.
 */
export const leadSync: InstrumentPreset = {
  id: 'leads.sync.hard',
  name: 'Sync Lead',
  category: 'leads',
  engine: 'MonoSynth',
  options: {
    oscillator: {
      type: 'sawtooth',
    },
    filter: {
      type: 'lowpass',
      frequency: 4000,
      rolloff: -12,
      Q: 4,
    },
    envelope: {
      attack: 0.01,
      decay: 0.2,
      sustain: 0.5,
      release: 0.3,
    },
    filterEnvelope: {
      attack: 0.01,
      decay: 0.15,
      sustain: 0.3,
      release: 0.2,
      baseFrequency: 800,
      octaves: 2,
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
  chain: [{ type: 'distortion', options: { distortion: 0.3 } }],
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
      path: 'chain.0.options.distortion',
      min: 0.05,
      max: 0.8,
    },
  ],
  tags: ['lead', 'sync', 'aggressive', 'distortion', 'hard'],
  description:
    'Hard-edge sync lead with aggressive sawtooth, distortion chain insert, and filter/drive macros.',
}
