import type { SynthProfile } from './types.js'

export const dreamBell: SynthProfile = {
  kind: 'synth',
  description: 'Glassy-warm DX7 FM electric bell shimmer for atmospheric arps',
  range: [48, 108],
  level: -1,
  voices: 6,
  oscillator: { type: 'sine', copies: 1, spread: 0 },
  fm: { harmonicity: 3.5, modulationIndex: 3.2 },
  highpass: 240,
  chorus: { frequency: 0.5, delayTime: 4.2, depth: 0.7, wet: 0.75 },
  filter: {
    closed: 700,
    octaves: 3,
    resonance: 1.2,
    attack: 0.002,
    decay: 0.35,
    sustain: 0.22,
    release: 0.35,
  },
  loudness: { attack: 0.003, decay: 0.42, sustain: 0.22, release: 0.35 },
}
