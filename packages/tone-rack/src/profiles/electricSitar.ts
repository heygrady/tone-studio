import type { SynthProfile } from './types.js'

export const electricSitar: SynthProfile = {
  kind: 'synth',
  description:
    'Resonant buzzing electric sitar with nasal bridge formant and singing slide',
  range: [40, 88],
  level: -7,
  voices: 1,
  oscillator: { type: 'sawtooth', copies: 2, spread: 14 },
  glide: 0.06,
  velocityFilter: 0.6,
  drift: { rate: 0.3, depth: 5 },
  highpass: 240,
  filter: {
    closed: 960,
    octaves: 2.5,
    resonance: 4.0,
    attack: 0.004,
    decay: 0.42,
    sustain: 0.48,
    release: 0.26,
  },
  loudness: { attack: 0.004, decay: 0.48, sustain: 0.52, release: 0.26 },
}
