import type { SynthProfile } from './types.js'

export const funkClav: SynthProfile = {
  kind: 'synth',
  description:
    'Snappy Hohner Clavinet D6 rubber-hammer electro-mechanical funk pluck',
  range: [36, 96],
  level: 1.5,
  voices: 6,
  oscillator: { type: 'sawtooth', copies: 2, spread: 5 },
  velocityFilter: 0.8,
  highpass: 140,
  filter: {
    closed: 620,
    octaves: 3.1,
    resonance: 3.2,
    attack: 0.002,
    decay: 0.16,
    sustain: 0.2,
    release: 0.09,
  },
  loudness: { attack: 0.002, decay: 0.18, sustain: 0.2, release: 0.08 },
}
