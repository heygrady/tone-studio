import type { SynthProfile } from './types.js'

export const modularArp: SynthProfile = {
  kind: 'synth',
  description: 'Crisp resonant Prophet-style 16th-note pulse arpeggiator',
  range: [36, 108],
  level: 0,
  oscillator: { type: 'sawtooth', copies: 2, spread: 12 },
  glide: 0.02,
  velocityFilter: 0.5,
  highpass: 220,
  filter: {
    closed: 600,
    octaves: 2.8,
    resonance: 2.0,
    attack: 0.002,
    decay: 0.16,
    sustain: 0.18,
    release: 0.11,
  },
  loudness: { attack: 0.002, decay: 0.18, sustain: 0.28, release: 0.1 },
}
