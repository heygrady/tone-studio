import type { SynthProfile } from './types.js'

export const funkStrat: SynthProfile = {
  kind: 'synth',
  description:
    'Crisp Nile Rodgers single-coil Stratocaster funk skank with tight bridge bite',
  range: [40, 88],
  level: 3,
  voices: 6,
  oscillator: { type: 'sawtooth', copies: 2, spread: 6 },
  velocityFilter: 0.72,
  highpass: 180,
  filter: {
    closed: 820,
    octaves: 2.6,
    resonance: 2.1,
    attack: 0.002,
    decay: 0.14,
    sustain: 0.18,
    release: 0.08,
  },
  loudness: { attack: 0.002, decay: 0.16, sustain: 0.16, release: 0.08 },
}
