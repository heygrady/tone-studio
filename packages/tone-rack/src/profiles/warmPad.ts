import type { SynthProfile } from './types.js'

export const warmPad: SynthProfile = {
  kind: 'synth',
  description: 'Soft chords of three saws each, that open slowly',
  range: [36, 96],
  level: -4,
  voices: 4,
  oscillator: { type: 'sawtooth', copies: 1, spread: 0 },
  velocityFilter: 0.4,
  drift: { rate: 0.3, depth: 6 },
  highpass: 180,
  ensemble: 'juno',
  chorus: { frequency: 0.55, delayTime: 4.5, depth: 0.72, wet: 0.75 },
  filter: {
    closed: 900,
    octaves: 1.8,
    resonance: 0.8,
    attack: 0.12,
    decay: 0.6,
    sustain: 0.6,
    release: 0.5,
  },
  loudness: { attack: 0.05, decay: 0.4, sustain: 0.8, release: 0.45 },
}
