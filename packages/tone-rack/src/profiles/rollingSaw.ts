import type { SynthProfile } from './types.js'

export const rollingSaw: SynthProfile = {
  kind: 'synth',
  description: 'Two saws that open and close with every note, over a sub',
  range: [24, 60],
  level: -4,
  oscillator: { type: 'sawtooth', copies: 2, spread: 14 },
  sub: -15,
  glide: 0.05,
  velocityFilter: 0.45,
  filter: {
    closed: 190,
    octaves: 3.7,
    resonance: 2.3,
    attack: 0.004,
    decay: 0.22,
    sustain: 0.33,
    release: 0.12,
  },
  loudness: { attack: 0.004, decay: 0.3, sustain: 0.65, release: 0.09 },
}
