import type { SynthProfile } from './types.js'

export const discoOrgan: SynthProfile = {
  kind: 'synth',
  description:
    'Punchy gospel-house drawbar organ with bright upper percussion chime',
  range: [36, 96],
  level: -7,
  voices: 8,
  oscillator: { type: 'sawtooth', copies: 2, spread: 8 },
  sub: -18,
  velocityFilter: 0.35,
  highpass: 80,
  chorus: { frequency: 1.1, delayTime: 2.6, depth: 0.45, wet: 0.4 },
  filter: {
    closed: 480,
    octaves: 3.0,
    resonance: 0.9,
    attack: 0.004,
    decay: 0.12,
    sustain: 0.85,
    release: 0.06,
  },
  loudness: { attack: 0.004, decay: 0.1, sustain: 0.88, release: 0.06 },
}
