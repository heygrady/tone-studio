import type { SynthProfile } from './types.js'

export const glassPluck: SynthProfile = {
  kind: 'synth',
  description: 'Short and bright, for notes that run',
  range: [36, 108],
  level: -5,
  oscillator: { type: 'square', copies: 2, spread: 10 },
  glide: 0.03,
  highpass: 220,
  filter: {
    closed: 500,
    octaves: 2.8,
    resonance: 2,
    attack: 0.002,
    decay: 0.16,
    sustain: 0.15,
    release: 0.12,
  },
  loudness: { attack: 0.002, decay: 0.18, sustain: 0.25, release: 0.1 },
}
