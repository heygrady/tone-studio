import type { SynthProfile } from './types.js'

export const cs80Sweep: SynthProfile = {
  kind: 'synth',
  description: 'Wide expressive CS-80 brass-string lead with lush vibrato',
  range: [36, 96],
  level: -7,
  voices: 4,
  oscillator: { type: 'sawtooth', copies: 3, spread: 24 },
  sub: -18,
  velocityFilter: 0.75,
  drift: { rate: 0.32, depth: 6 },
  vibrato: { rate: 5.2, depth: 15, delay: 0.22 },
  highpass: 160,
  ensemble: 'juno',
  chorus: { frequency: 0.55, delayTime: 4.0, depth: 0.7, wet: 0.68 },
  filter: {
    closed: 480,
    octaves: 3.1,
    resonance: 1.8,
    attack: 0.18,
    decay: 0.62,
    sustain: 0.68,
    release: 0.38,
  },
  loudness: { attack: 0.04, decay: 0.4, sustain: 0.82, release: 0.36 },
}
