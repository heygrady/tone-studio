import type { SynthProfile } from './types.js'

export const formantVox: SynthProfile = {
  kind: 'synth',
  description: 'Resonant vocal-formant wavetable lead with singing vibrato',
  range: [48, 108],
  level: -9.5,
  voices: 4,
  oscillator: { type: 'sawtooth', copies: 2, spread: 16 },
  velocityFilter: 0.55,
  drift: { rate: 0.36, depth: 5 },
  vibrato: { rate: 5.4, depth: 13, delay: 0.22 },
  highpass: 240,
  chorus: { frequency: 0.5, delayTime: 4.1, depth: 0.65, wet: 0.62 },
  filter: {
    closed: 650,
    octaves: 2.4,
    resonance: 3.2,
    attack: 0.06,
    decay: 0.4,
    sustain: 0.72,
    release: 0.3,
  },
  loudness: { attack: 0.07, decay: 0.35, sustain: 0.8, release: 0.3 },
}
