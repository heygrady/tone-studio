import type { InstrumentPreset } from '../types.js'

/**
 * 8-bit retro square wave lead with minimal filtering for raw digital character.
 *
 * Engine: MonoSynth — monophonic, no portamento for precise 8-bit articulation.
 * Role: Subtle lead voice. Raw square character with minimal filter coloring.
 */
export const leadChiptune: InstrumentPreset = {
  id: 'leads.chiptune.retro',
  name: 'Chiptune Lead',
  category: 'leads',
  engine: 'MonoSynth',
  options: {
    oscillator: {
      type: 'square',
    },
    filter: {
      type: 'lowpass',
      frequency: 6000,
      rolloff: -12,
      Q: 1,
    },
    envelope: {
      attack: 0.001,
      decay: 0.1,
      sustain: 0.8,
      release: 0.15,
    },
    filterEnvelope: {
      attack: 0.001,
      decay: 0.1,
      sustain: 0.7,
      release: 0.15,
      baseFrequency: 2000,
      octaves: 1.5,
    },
  },
  voiceArchitecture: {
    mode: 'monophonic',
  },
  mix: {
    volume: -6,
    defaultSends: {
      reverb: 0.15,
      delay: 0.2,
    },
  },
  macros: [
    {
      macro: 'timbre',
      path: 'options.filter.frequency',
      min: 1000,
      max: 10000,
      taper: 'exponential',
    },
    {
      macro: 'decay',
      path: 'options.envelope.decay',
      min: 0.02,
      max: 0.3,
      taper: 'linear',
    },
  ],
  tags: ['lead', 'square', 'chiptune', 'retro', '8-bit'],
  description:
    'Retro 8-bit square wave lead with minimal filtering, fast attack, and filter/decay macros.',
}
