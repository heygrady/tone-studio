import type { SynthProfile } from './types.js'

export const nylonPluck: SynthProfile = {
  kind: 'synth',
  description:
    'Warm fingerpicked nylon-string acoustic pluck with mellow wood resonance',
  range: [40, 88],
  level: 0,
  voices: 6,
  oscillator: { type: 'sawtooth', copies: 2, spread: 4 },
  velocityFilter: 0.45,
  highpass: 80,
  filter: {
    closed: 340,
    octaves: 2.8,
    resonance: 1.0,
    attack: 0.006,
    decay: 0.28,
    sustain: 0.22,
    release: 0.22,
  },
  loudness: { attack: 0.006, decay: 0.34, sustain: 0.24, release: 0.24 },
}
