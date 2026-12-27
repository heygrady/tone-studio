import type { SynthProfile } from './types.js'

export const slapBass: SynthProfile = {
  kind: 'synth',
  description: 'Bright percussive 80s FM/pop synth bass with snappy attack',
  range: [24, 64],
  level: -3.5,
  oscillator: { type: 'triangle', copies: 1, spread: 0 },
  fm: { harmonicity: 5, modulationIndex: 4.5 },
  sub: -13,
  glide: 0.02,
  velocityFilter: 0.5,
  filter: {
    closed: 220,
    octaves: 3.8,
    resonance: 2,
    attack: 0.002,
    decay: 0.16,
    sustain: 0.3,
    release: 0.1,
  },
  loudness: { attack: 0.002, decay: 0.25, sustain: 0.65, release: 0.1 },
}
