import type { SynthProfile } from './types.js'

export const hammondB3: SynthProfile = {
  kind: 'synth',
  description:
    'Warm 9-drawbar Hammond B3 tonewheel organ with key-click and scanner swirl',
  range: [36, 96],
  level: -7,
  voices: 8,
  oscillator: { type: 'sawtooth', copies: 2, spread: 6 },
  sub: -16,
  velocityFilter: 0.25,
  drift: { rate: 0.28, depth: 3 },
  highpass: 80,
  chorus: { frequency: 0.9, delayTime: 3.0, depth: 0.52, wet: 0.48 },
  filter: {
    closed: 420,
    octaves: 3.0,
    resonance: 0.7,
    attack: 0.006,
    decay: 0.14,
    sustain: 0.92,
    release: 0.08,
  },
  loudness: { attack: 0.006, decay: 0.08, sustain: 0.95, release: 0.07 },
}
