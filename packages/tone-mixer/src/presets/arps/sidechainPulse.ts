import type { InstrumentPreset } from '../types.js'

/**
 * Pulsing mono arp designed to sit in sidechained synthwave/chillwave mixes.
 */
export const arpSidechainPulse: InstrumentPreset = {
  id: 'arps.sidechain.pulse',
  name: 'Arp Sidechain Pulse',
  category: 'arps',
  engine: 'MonoSynth',
  options: {
    oscillator: {
      type: 'square',
    },
    filter: {
      type: 'lowpass',
      frequency: 2000,
      Q: 1.3,
      rolloff: -24,
    },
    envelope: {
      attack: 0.001,
      decay: 0.18,
      sustain: 0.12,
      release: 0.12,
    },
    filterEnvelope: {
      attack: 0.001,
      decay: 0.16,
      sustain: 0.14,
      release: 0.1,
      baseFrequency: 350,
      octaves: 2.3,
    },
  },
  voiceArchitecture: {
    mode: 'monophonic',
    portamento: 0.018,
  },
  mix: {
    volume: -8,
    defaultSends: {
      chorus: 0.14,
      delay: 0.16,
      reverb: 0.1,
    },
    sidechain: {
      isTarget: true,
    },
  },
  macros: [
    {
      macro: 'timbre',
      path: 'options.filter.frequency',
      min: 350,
      max: 4200,
      taper: 'exponential',
    },
    {
      macro: 'expression',
      path: 'mix.defaultSends.delay',
      min: 0.05,
      max: 0.3,
    },
  ],
  tags: ['arp', 'pulse', 'sidechain', 'synthwave', 'chillwave'],
  description:
    'Focused pulse arp tuned for sidechain-heavy mixes with controlled ambience.',
}
