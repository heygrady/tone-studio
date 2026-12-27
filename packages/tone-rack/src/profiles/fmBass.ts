import type { SynthProfile } from './types.js'

export const fmBass: SynthProfile = {
  kind: 'synth',
  description: 'Punchy DX7-style harmonic FM bass with snappy attack',
  range: [24, 60],
  level: -5,
  oscillator: { type: 'triangle', copies: 1, spread: 0 },
  fm: { harmonicity: 3, modulationIndex: 5 },
  sub: -14,
  glide: 0.04,
  filter: {
    closed: 180,
    octaves: 3.6,
    resonance: 2,
    attack: 0.002,
    decay: 0.2,
    sustain: 0.35,
    release: 0.12,
  },
  loudness: { attack: 0.002, decay: 0.3, sustain: 0.72, release: 0.12 },
}
