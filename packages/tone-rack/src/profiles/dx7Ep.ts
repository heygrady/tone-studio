import type { SynthProfile } from './types.js'

export const dx7Ep: SynthProfile = {
  kind: 'synth',
  description: 'Glassy 80s DX7 FM electric piano tines with velocity bite',
  range: [36, 96],
  level: -2,
  voices: 6,
  oscillator: { type: 'sine', copies: 1, spread: 0 },
  fm: { harmonicity: 2.0, modulationIndex: 2.8 },
  velocityFilter: 0.55,
  drift: { rate: 0.22, depth: 3 },
  highpass: 220,
  chorus: { frequency: 0.55, delayTime: 4.0, depth: 0.62, wet: 0.58 },
  filter: {
    closed: 620,
    octaves: 3.0,
    resonance: 0.9,
    attack: 0.004,
    decay: 0.45,
    sustain: 0.35,
    release: 0.32,
  },
  loudness: { attack: 0.005, decay: 0.5, sustain: 0.38, release: 0.34 },
}
