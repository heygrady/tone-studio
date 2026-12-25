import type { InstrumentPreset } from '../types.js'

/**
 * Smooth sine lead with expressive portamento emulating theremin vocal quality.
 *
 * Engine: MonoSynth — monophonic with slow portamento for expressive glide.
 * Role: Melodic lead voice. Sine purity with gentle filtering for warmth.
 */
export const leadTheremin: InstrumentPreset = {
  id: 'leads.theremin.smooth',
  name: 'Theremin Lead',
  category: 'leads',
  engine: 'MonoSynth',
  options: {
    oscillator: {
      type: 'sine',
    },
    filter: {
      type: 'lowpass',
      frequency: 2500,
      rolloff: -12,
      Q: 1,
    },
    envelope: {
      attack: 0.1,
      decay: 0.2,
      sustain: 0.8,
      release: 0.5,
    },
    filterEnvelope: {
      attack: 0.1,
      decay: 0.15,
      sustain: 0.6,
      release: 0.4,
      baseFrequency: 400,
      octaves: 2,
    },
  },
  voiceArchitecture: {
    mode: 'monophonic',
    portamento: 0.15,
  },
  mix: {
    volume: -6,
    defaultSends: {
      reverb: 0.35,
      delay: 0.15,
    },
  },
  macros: [
    {
      macro: 'timbre',
      path: 'options.filter.frequency',
      min: 300,
      max: 4000,
      taper: 'exponential',
    },
    {
      macro: 'expression',
      path: 'options.envelope.attack',
      min: 0.02,
      max: 0.3,
      taper: 'linear',
    },
  ],
  tags: ['lead', 'sine', 'theremin', 'smooth', 'expressive', 'glide'],
  description:
    'Smooth sine theremin lead with expressive portamento glide and vocal-like quality.',
}
