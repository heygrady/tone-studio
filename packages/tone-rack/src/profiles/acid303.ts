import type { SynthProfile } from './types.js'

export const acid303: SynthProfile = {
  kind: 'synth',
  description:
    'Squelchy resonant TB-303 ladder bass with snappy accent and fingered slide',
  range: [24, 64],
  level: -7,
  oscillator: { type: 'sawtooth', copies: 1, spread: 0 },
  sub: -14,
  glide: 0.065,
  velocityFilter: 0.85,
  filter: {
    closed: 150,
    octaves: 4.2,
    resonance: 5.8,
    attack: 0.002,
    decay: 0.16,
    sustain: 0.18,
    release: 0.09,
  },
  loudness: { attack: 0.002, decay: 0.24, sustain: 0.58, release: 0.09 },
}
