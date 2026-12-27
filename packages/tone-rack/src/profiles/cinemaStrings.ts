import type { SynthProfile } from './types.js'

export const cinemaStrings: SynthProfile = {
  kind: 'synth',
  description: 'Lush evolving neo-romantic string ensemble pad',
  range: [36, 96],
  level: -8,
  voices: 8,
  oscillator: { type: 'sawtooth', copies: 4, spread: 30 },
  filter: {
    closed: 650,
    octaves: 2.2,
    resonance: 0.9,
    attack: 0.18,
    decay: 0.65,
    sustain: 0.65,
    release: 0.42,
  },
  loudness: { attack: 0.04, decay: 0.45, sustain: 0.85, release: 0.4 },
}
