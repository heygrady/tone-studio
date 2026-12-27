import type { SynthProfile } from './types.js'

export const subDrone: SynthProfile = {
  kind: 'synth',
  description: 'Deep warm analog sub-bass and octave drone anchor',
  range: [24, 60],
  level: -5,
  oscillator: { type: 'sawtooth', copies: 2, spread: 8 },
  sub: -6,
  glide: 0.08,
  filter: {
    closed: 150,
    octaves: 3.3,
    resonance: 1.4,
    attack: 0.012,
    decay: 0.32,
    sustain: 0.42,
    release: 0.2,
  },
  loudness: { attack: 0.006, decay: 0.35, sustain: 0.8, release: 0.16 },
}
