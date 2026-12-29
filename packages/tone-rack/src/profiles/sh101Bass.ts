import type { SynthProfile } from './types.js'

export const sh101Bass: SynthProfile = {
  kind: 'synth',
  description: 'Tight resonant 80s sequenced pluck/acid synth bass',
  range: [24, 64],
  level: -7.5,
  oscillator: { type: 'square', copies: 1, spread: 0 },
  sub: -10,
  glide: 0.035,
  pitchEnv: { amount: 0.08, decay: 0.035 },
  velocityFilter: 0.5,
  filter: {
    closed: 160,
    octaves: 4.1,
    resonance: 4.2,
    attack: 0.002,
    decay: 0.14,
    sustain: 0.22,
    release: 0.09,
  },
  loudness: { attack: 0.002, decay: 0.22, sustain: 0.52, release: 0.08 },
}
