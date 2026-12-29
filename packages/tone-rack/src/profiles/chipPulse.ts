import type { SynthProfile } from './types.js'

export const chipPulse: SynthProfile = {
  kind: 'synth',
  description: 'Crisp retro-arcade square pulse arp for fast 16th sequences',
  range: [36, 108],
  level: -2.5,
  voices: 4,
  oscillator: { type: 'square', copies: 2, spread: 8 },
  velocityFilter: 0.45,
  highpass: 240,
  filter: {
    closed: 700,
    octaves: 2.8,
    resonance: 1.2,
    attack: 0.002,
    decay: 0.14,
    sustain: 0.22,
    release: 0.09,
  },
  loudness: { attack: 0.003, decay: 0.16, sustain: 0.24, release: 0.09 },
}
