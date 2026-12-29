import type { SynthProfile } from './types.js'

export const moogBass: SynthProfile = {
  kind: 'synth',
  description:
    'Warm fat analog Minimoog/Juno saw-sub with lush lowpass envelope',
  range: [24, 60],
  level: -6,
  oscillator: { type: 'sawtooth', copies: 3, spread: 16 },
  sub: -8,
  glide: 0.055,
  pitchEnv: { amount: 0.16, decay: 0.035 },
  velocityFilter: 0.4,
  drift: { rate: 0.3, depth: 4 },
  filter: {
    closed: 140,
    octaves: 3.4,
    resonance: 1.8,
    attack: 0.008,
    decay: 0.28,
    sustain: 0.42,
    release: 0.16,
  },
  loudness: { attack: 0.006, decay: 0.32, sustain: 0.78, release: 0.14 },
}
