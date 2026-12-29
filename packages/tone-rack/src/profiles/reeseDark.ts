import type { SynthProfile } from './types.js'

export const reeseDark: SynthProfile = {
  kind: 'synth',
  description:
    'Menacing detuned low-mid Reese saw bass growl for darksynth and forge tracks',
  range: [24, 60],
  level: -7,
  oscillator: { type: 'sawtooth', copies: 3, spread: 26 },
  sub: -10,
  glide: 0.055,
  velocityFilter: 0.55,
  drift: { rate: 0.3, depth: 5 },
  filter: {
    closed: 190,
    octaves: 3.1,
    resonance: 1.8,
    attack: 0.008,
    decay: 0.32,
    sustain: 0.55,
    release: 0.18,
  },
  loudness: { attack: 0.006, decay: 0.35, sustain: 0.82, release: 0.16 },
}
