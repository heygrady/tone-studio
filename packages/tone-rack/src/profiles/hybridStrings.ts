import type { SynthProfile } from './types.js'

/** Zero-asset hybrid orchestral string ensemble for warm cinematic swells and pads. */
export const hybridStrings: SynthProfile = {
  kind: 'synth',
  description:
    'Warm bowed hybrid orchestral ensemble with delayed vibrato and low cello body',
  range: [36, 96],
  level: -6,
  voices: 5,
  oscillator: { type: 'sawtooth', copies: 1, spread: 0 },
  sub: -24,
  shimmer: -18,
  velocityFilter: 0.5,
  drift: { rate: 0.2, depth: 6 },
  vibrato: { rate: 5.2, depth: 10, delay: 0.22 },
  highpass: 110,
  ensemble: 'solina',
  chorus: { frequency: 0.38, delayTime: 5.6, depth: 0.82, wet: 0.84 },
  filter: {
    closed: 640,
    octaves: 2.4,
    resonance: 0.75,
    attack: 0.21,
    decay: 0.75,
    sustain: 0.75,
    release: 0.38,
  },
  loudness: { attack: 0.035, decay: 0.5, sustain: 0.9, release: 0.38 },
}
