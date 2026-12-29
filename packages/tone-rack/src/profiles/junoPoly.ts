import type { SynthProfile } from './types.js'

export const junoPoly: SynthProfile = {
  kind: 'synth',
  description:
    'Snappy 80s Juno-60 polyphonic comping and stab keys with warm chorus',
  range: [36, 96],
  level: -5,
  voices: 5,
  oscillator: { type: 'sawtooth', copies: 2, spread: 14 },
  velocityFilter: 0.55,
  drift: { rate: 0.32, depth: 5 },
  highpass: 220,
  ensemble: 'juno',
  chorus: { frequency: 0.6, delayTime: 4.0, depth: 0.65, wet: 0.62 },
  filter: {
    closed: 620,
    octaves: 2.6,
    resonance: 1.5,
    attack: 0.015,
    decay: 0.28,
    sustain: 0.48,
    release: 0.26,
  },
  loudness: { attack: 0.015, decay: 0.3, sustain: 0.58, release: 0.25 },
}
