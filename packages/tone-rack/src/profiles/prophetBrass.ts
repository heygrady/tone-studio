import type { SynthProfile } from './types.js'

export const prophetBrass: SynthProfile = {
  kind: 'synth',
  description: 'Warm biting Prophet-5 poly-brass chord swell for big choruses',
  range: [36, 96],
  level: -6,
  voices: 5,
  oscillator: { type: 'sawtooth', copies: 3, spread: 18 },
  velocityFilter: 0.6,
  drift: { rate: 0.28, depth: 6 },
  highpass: 180,
  chorus: { frequency: 0.48, delayTime: 4.2, depth: 0.6, wet: 0.55 },
  filter: {
    closed: 480,
    octaves: 2.8,
    resonance: 1.8,
    attack: 0.08,
    decay: 0.42,
    sustain: 0.62,
    release: 0.34,
  },
  loudness: { attack: 0.04, decay: 0.36, sustain: 0.72, release: 0.32 },
}
