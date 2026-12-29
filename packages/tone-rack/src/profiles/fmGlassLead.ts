import type { SynthProfile } from './types.js'

export const fmGlassLead: SynthProfile = {
  kind: 'synth',
  description:
    'Biting velocity-sensitive DX7 glass lead with sustained shimmer',
  range: [48, 108],
  level: -6,
  voices: 4,
  oscillator: { type: 'sine', copies: 1, spread: 0 },
  fm: { harmonicity: 2.0, modulationIndex: 4.2 },
  velocityFilter: 0.65,
  vibrato: { rate: 5.5, depth: 11, delay: 0.22 },
  highpass: 240,
  chorus: { frequency: 0.65, delayTime: 3.4, depth: 0.5, wet: 0.45 },
  filter: {
    closed: 1000,
    octaves: 2.6,
    resonance: 1.1,
    attack: 0.005,
    decay: 0.32,
    sustain: 0.68,
    release: 0.24,
  },
  loudness: { attack: 0.008, decay: 0.28, sustain: 0.74, release: 0.24 },
}
