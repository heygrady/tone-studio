import type { SynthProfile } from './types.js'

export const cinemaStrings: SynthProfile = {
  kind: 'synth',
  description: 'Lush evolving neo-romantic string ensemble pad',
  range: [36, 96],
  level: -5,
  voices: 5,
  oscillator: { type: 'sawtooth', copies: 1, spread: 0 },
  shimmer: -18,
  velocityFilter: 0.45,
  drift: { rate: 0.25, depth: 7 },
  highpass: 180,
  ensemble: 'solina',
  chorus: { frequency: 0.45, delayTime: 5.0, depth: 0.78, wet: 0.8 },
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
