import type { SynthProfile } from './types.js'

export const analogBrass: SynthProfile = {
  kind: 'synth',
  description: 'Slow-blooming detuned cinematic analog horn swell',
  range: [36, 96],
  level: -6.5,
  voices: 4,
  oscillator: { type: 'sawtooth', copies: 2, spread: 22 },
  sub: -16,
  velocityFilter: 0.55,
  drift: { rate: 0.35, depth: 5 },
  vibrato: { rate: 5.2, depth: 10, delay: 0.24 },
  highpass: 140,
  ensemble: 'juno',
  chorus: { frequency: 0.6, delayTime: 3.8, depth: 0.65, wet: 0.65 },
  filter: {
    closed: 420,
    octaves: 2.9,
    resonance: 1.6,
    attack: 0.15,
    decay: 0.55,
    sustain: 0.55,
    release: 0.32,
  },
  loudness: { attack: 0.03, decay: 0.35, sustain: 0.78, release: 0.3 },
}
