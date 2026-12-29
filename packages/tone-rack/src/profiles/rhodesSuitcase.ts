import type { SynthProfile } from './types.js'

export const rhodesSuitcase: SynthProfile = {
  kind: 'synth',
  description:
    'Warm bell-tine Fender Rhodes Suitcase electric piano with velocity bark',
  range: [36, 96],
  level: -2,
  voices: 6,
  oscillator: { type: 'sine', copies: 1, spread: 0 },
  fm: { harmonicity: 2.0, modulationIndex: 2.1 },
  velocityFilter: 0.7,
  drift: { rate: 0.2, depth: 3 },
  highpass: 160,
  chorus: { frequency: 0.45, delayTime: 4.4, depth: 0.42, wet: 0.35 },
  filter: {
    closed: 540,
    octaves: 2.7,
    resonance: 0.8,
    attack: 0.005,
    decay: 0.52,
    sustain: 0.42,
    release: 0.36,
  },
  loudness: { attack: 0.006, decay: 0.56, sustain: 0.44, release: 0.36 },
}
