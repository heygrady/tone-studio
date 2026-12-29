import type { SynthProfile } from './types.js'

export const trancePluck: SynthProfile = {
  kind: 'synth',
  description:
    'Crisp detuned supersaw trance pluck with snappy filter decay for driving arps',
  range: [36, 108],
  level: -0.5,
  voices: 5,
  oscillator: { type: 'sawtooth', copies: 3, spread: 18 },
  velocityFilter: 0.55,
  drift: { rate: 0.3, depth: 4 },
  highpass: 260,
  chorus: { frequency: 0.65, delayTime: 3.4, depth: 0.5, wet: 0.45 },
  filter: {
    closed: 550,
    octaves: 3.1,
    resonance: 1.4,
    attack: 0.004,
    decay: 0.19,
    sustain: 0.16,
    release: 0.14,
  },
  loudness: { attack: 0.005, decay: 0.24, sustain: 0.18, release: 0.14 },
}
