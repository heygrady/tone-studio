import type { InstrumentPreset } from '../types.js'

/**
 * Breathy flute-like sine lead with subtle portamento and soft attack.
 *
 * Engine: MonoSynth — monophonic with gentle portamento for legato phrasing.
 * Role: Melodic lead voice. Clean sine tone with gentle filter breath.
 */
export const leadFlute: InstrumentPreset = {
  id: 'leads.flute.breathy',
  name: 'Flute Lead',
  category: 'leads',
  engine: 'MonoSynth',
  options: {
    oscillator: {
      type: 'sine',
    },
    filter: {
      type: 'lowpass',
      frequency: 3000,
      rolloff: -12,
      Q: 1,
    },
    envelope: {
      attack: 0.06,
      decay: 0.25,
      sustain: 0.7,
      release: 0.4,
    },
    filterEnvelope: {
      attack: 0.05,
      decay: 0.2,
      sustain: 0.5,
      release: 0.3,
      baseFrequency: 500,
      octaves: 2,
    },
  },
  voiceArchitecture: {
    mode: 'monophonic',
    portamento: 0.05,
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
      max: 5000,
      taper: 'exponential',
    },
    {
      macro: 'expression',
      path: 'options.envelope.attack',
      min: 0.02,
      max: 0.2,
      taper: 'linear',
    },
  ],
  tags: ['lead', 'sine', 'flute', 'breathy', 'soft', 'glide'],
  description:
    'Breathy flute-like sine lead with subtle portamento and gentle filter breath on each note.',
}
