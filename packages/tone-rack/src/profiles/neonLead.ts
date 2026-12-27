import type { SynthProfile } from './types.js'

export const neonLead: SynthProfile = {
  kind: 'synth',
  description: 'Three saws that sing over everything, and slide',
  range: [36, 108],
  level: -8,
  oscillator: { type: 'sawtooth', copies: 3, spread: 18 },
  sub: -18,
  glide: 0.045,
  velocityFilter: 0.5,
  drift: { rate: 0.45, depth: 4 },
  vibrato: { rate: 5.6, depth: 12, delay: 0.2 },
  highpass: 240,
  chorus: { frequency: 0.8, delayTime: 3.2, depth: 0.5, wet: 0.45 },
  filter: {
    closed: 900,
    octaves: 2,
    resonance: 1.2,
    attack: 0.01,
    decay: 0.4,
    sustain: 0.6,
    release: 0.25,
  },
  loudness: { attack: 0.012, decay: 0.3, sustain: 0.8, release: 0.22 },
}
