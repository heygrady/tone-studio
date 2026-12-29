import type { SynthProfile } from './types.js'

export const pinkArpGuitar: SynthProfile = {
  kind: 'synth',
  description:
    'Clean wide-chorus Stratocaster arpeggio guitar for atmospheric space-prog',
  range: [40, 88],
  level: -2,
  voices: 6,
  oscillator: { type: 'sawtooth', copies: 2, spread: 8 },
  velocityFilter: 0.58,
  drift: { rate: 0.24, depth: 3 },
  highpass: 160,
  chorus: { frequency: 0.48, delayTime: 4.2, depth: 0.62, wet: 0.55 },
  filter: {
    closed: 680,
    octaves: 2.4,
    resonance: 1.5,
    attack: 0.004,
    decay: 0.34,
    sustain: 0.38,
    release: 0.22,
  },
  loudness: { attack: 0.004, decay: 0.38, sustain: 0.42, release: 0.24 },
}
