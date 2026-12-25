import type { InstrumentPreset } from '../types.js'

/**
 * Clean percussive pluck lead with triangle oscillator and fast decay.
 *
 * Engine: MonoSynth — monophonic, no portamento for precise pluck attacks.
 * Role: Subtle lead voice. Clean triangle tone with defined pluck transient.
 */
export const leadPlucky: InstrumentPreset = {
  id: 'leads.plucky.bright',
  name: 'Plucky Lead',
  category: 'leads',
  engine: 'MonoSynth',
  options: {
    oscillator: {
      type: 'triangle',
    },
    filter: {
      type: 'lowpass',
      frequency: 3500,
      rolloff: -12,
      Q: 1.5,
    },
    envelope: {
      attack: 0.002,
      decay: 0.18,
      sustain: 0.12,
      release: 0.2,
    },
    filterEnvelope: {
      attack: 0.002,
      decay: 0.15,
      sustain: 0.2,
      release: 0.2,
      baseFrequency: 600,
      octaves: 2.5,
    },
  },
  voiceArchitecture: {
    mode: 'monophonic',
  },
  mix: {
    volume: -6,
    defaultSends: {
      reverb: 0.3,
      delay: 0.1,
    },
  },
  macros: [
    {
      macro: 'timbre',
      path: 'options.filter.frequency',
      min: 400,
      max: 6000,
      taper: 'exponential',
    },
    {
      macro: 'decay',
      path: 'options.envelope.decay',
      min: 0.05,
      max: 0.4,
      taper: 'linear',
    },
  ],
  tags: ['lead', 'triangle', 'pluck', 'percussive', 'clean'],
  description:
    'Clean percussive pluck lead with triangle oscillator, fast decay, and filter/decay macros.',
}
