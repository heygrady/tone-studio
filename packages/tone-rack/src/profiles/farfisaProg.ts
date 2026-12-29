import type { SynthProfile } from './types.js'

export const farfisaProg: SynthProfile = {
  kind: 'synth',
  description:
    'Reedy transistor Farfisa Compact combo organ for psychedelic space-prog',
  range: [36, 96],
  level: -7,
  voices: 8,
  oscillator: { type: 'sawtooth', copies: 2, spread: 8 },
  velocityFilter: 0.2,
  vibrato: { rate: 5.8, depth: 10, delay: 0.12 },
  highpass: 80,
  chorus: { frequency: 0.75, delayTime: 2.8, depth: 0.4, wet: 0.35 },
  filter: {
    closed: 520,
    octaves: 3.0,
    resonance: 1.2,
    attack: 0.005,
    decay: 0.12,
    sustain: 0.92,
    release: 0.07,
  },
  loudness: { attack: 0.005, decay: 0.08, sustain: 0.94, release: 0.06 },
}
