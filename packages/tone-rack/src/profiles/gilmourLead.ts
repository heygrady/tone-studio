import type { SynthProfile } from './types.js'

export const gilmourLead: SynthProfile = {
  kind: 'synth',
  description:
    'Soaring sustained Stratocaster lead with singing legato vibrato and neck warmth',
  range: [40, 88],
  level: -8,
  voices: 1,
  oscillator: { type: 'sawtooth', copies: 2, spread: 10 },
  glide: 0.08,
  velocityFilter: 0.55,
  drift: { rate: 0.35, depth: 4 },
  vibrato: { rate: 5.4, depth: 16, delay: 0.28 },
  pitchEnv: { amount: 0.5, decay: 0.045 },
  highpass: 150,
  chorus: { frequency: 0.55, delayTime: 3.4, depth: 0.38, wet: 0.32 },
  filter: {
    closed: 740,
    octaves: 2.3,
    resonance: 1.8,
    attack: 0.015,
    decay: 0.45,
    sustain: 0.72,
    release: 0.32,
  },
  loudness: { attack: 0.018, decay: 0.35, sustain: 0.85, release: 0.28 },
}
