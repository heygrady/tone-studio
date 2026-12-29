import type { SynthProfile } from './types.js'

export const glassPad: SynthProfile = {
  kind: 'synth',
  description:
    'Ethereal shimmering air and glass pad with gentle delayed vibrato',
  range: [36, 96],
  level: -4,
  voices: 5,
  oscillator: { type: 'sawtooth', copies: 1, spread: 0 },
  shimmer: -16,
  velocityFilter: 0.4,
  drift: { rate: 0.24, depth: 5 },
  vibrato: { rate: 5.0, depth: 9, delay: 0.28 },
  highpass: 220,
  ensemble: 'solina',
  chorus: { frequency: 0.42, delayTime: 5.2, depth: 0.78, wet: 0.8 },
  filter: {
    closed: 680,
    octaves: 2.3,
    resonance: 1.1,
    attack: 0.2,
    decay: 0.65,
    sustain: 0.75,
    release: 0.5,
  },
  loudness: { attack: 0.045, decay: 0.5, sustain: 0.86, release: 0.48 },
}
