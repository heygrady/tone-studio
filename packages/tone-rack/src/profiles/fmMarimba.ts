import type { SynthProfile } from './types.js'

export const fmMarimba: SynthProfile = {
  kind: 'synth',
  description: 'Woody warm 80s FM mallet and kalimba pluck for hypnotic arps',
  range: [36, 108],
  level: 1,
  voices: 6,
  oscillator: { type: 'sine', copies: 1, spread: 0 },
  fm: { harmonicity: 3.0, modulationIndex: 2.2 },
  velocityFilter: 0.5,
  highpass: 240,
  filter: {
    closed: 580,
    octaves: 2.8,
    resonance: 0.9,
    attack: 0.002,
    decay: 0.18,
    sustain: 0.08,
    release: 0.16,
  },
  loudness: { attack: 0.003, decay: 0.22, sustain: 0.08, release: 0.18 },
}
