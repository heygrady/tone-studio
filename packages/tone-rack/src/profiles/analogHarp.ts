import type { SynthProfile } from './types.js'

export const analogHarp: SynthProfile = {
  kind: 'synth',
  description:
    'Lush shimmering pizzicato and analog harp arp for ambient skies',
  range: [36, 108],
  level: -2,
  voices: 6,
  oscillator: { type: 'sawtooth', copies: 2, spread: 12 },
  velocityFilter: 0.45,
  drift: { rate: 0.28, depth: 4 },
  vibrato: { rate: 5.0, depth: 6, delay: 0.35 },
  highpass: 240,
  chorus: { frequency: 0.5, delayTime: 4.0, depth: 0.65, wet: 0.68 },
  filter: {
    closed: 620,
    octaves: 2.6,
    resonance: 1.1,
    attack: 0.006,
    decay: 0.42,
    sustain: 0.24,
    release: 0.34,
  },
  loudness: { attack: 0.008, decay: 0.5, sustain: 0.26, release: 0.35 },
}
