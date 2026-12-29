import type { SynthProfile } from './types.js'

export const syncScream: SynthProfile = {
  kind: 'synth',
  description: 'Aggressive hard-sync mono lead with snappy attack bite',
  range: [48, 108],
  level: -9,
  oscillator: { type: 'sawtooth', copies: 2, spread: 14 },
  sub: -16,
  glide: 0.035,
  velocityFilter: 0.7,
  drift: { rate: 0.38, depth: 3 },
  vibrato: { rate: 5.8, depth: 9, delay: 0.24 },
  highpass: 260,
  filter: {
    closed: 1200,
    octaves: 2.5,
    resonance: 2.4,
    attack: 0.005,
    decay: 0.28,
    sustain: 0.65,
    release: 0.18,
  },
  loudness: { attack: 0.008, decay: 0.25, sustain: 0.78, release: 0.18 },
}
