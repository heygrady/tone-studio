import type { InstrumentPreset } from '../types.js'

/**
 * OB-style brass stab arp with a broad harmonically rich body.
 */
export const arpObStaccato: InstrumentPreset = {
  id: 'arps.ob.staccato',
  name: 'Arp OB Staccato',
  category: 'arps',
  engine: 'MonoSynth',
  options: {
    oscillator: {
      type: 'sawtooth',
    },
    filter: {
      type: 'lowpass',
      frequency: 3000,
      Q: 1.2,
      rolloff: -12,
    },
    envelope: {
      attack: 0.002,
      decay: 0.16,
      sustain: 0.07,
      release: 0.1,
    },
    filterEnvelope: {
      attack: 0.002,
      decay: 0.14,
      sustain: 0.09,
      release: 0.08,
      baseFrequency: 500,
      octaves: 2.1,
    },
  },
  voiceArchitecture: {
    mode: 'monophonic',
    portamento: 0.01,
  },
  mix: {
    volume: -7,
    pan: 0.08,
    defaultSends: {
      chorus: 0.14,
      reverb: 0.09,
      delay: 0.08,
    },
  },
  macros: [
    { macro: 'decay', path: 'options.envelope.decay', min: 0.08, max: 0.35 },
    { macro: 'color', path: 'mix.pan', min: -0.2, max: 0.2 },
  ],
  tags: ['arp', 'ob', 'brass', 'staccato', 'poly'],
  description:
    'OB-inspired staccato arp with brass-like harmonics and gentle stereo width.',
}
