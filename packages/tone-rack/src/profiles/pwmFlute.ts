import type { SynthProfile } from './types.js'

export const pwmFlute: SynthProfile = {
  kind: 'synth',
  description: 'Airy modulated PWM and hollow flute lead for calm skies',
  range: [48, 108],
  level: -6,
  oscillator: { type: 'sawtooth', copies: 2, spread: 8 },
  glide: 0.04,
  velocityFilter: 0.45,
  drift: { rate: 0.4, depth: 4 },
  vibrato: { rate: 5.1, depth: 11, delay: 0.18 },
  highpass: 220,
  chorus: { frequency: 0.45, delayTime: 3.8, depth: 0.55, wet: 0.55 },
  filter: {
    closed: 540,
    octaves: 2.2,
    resonance: 1.0,
    attack: 0.03,
    decay: 0.35,
    sustain: 0.82,
    release: 0.32,
  },
  loudness: { attack: 0.025, decay: 0.32, sustain: 0.85, release: 0.34 },
}
