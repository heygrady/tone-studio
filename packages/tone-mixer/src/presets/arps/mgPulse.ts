import type { InstrumentPreset } from '../types.js'

/**
 * Tight MG pulse arp with dry attack and minimal release for rhythmic clarity.
 */
export const arpMgPulse: InstrumentPreset = {
  id: 'arps.mg.pulse',
  name: 'Arp MG Pulse',
  category: 'arps',
  engine: 'MonoSynth',
  options: {
    oscillator: {
      type: 'square',
    },
    filter: {
      type: 'lowpass',
      frequency: 2200,
      Q: 0.8,
      rolloff: -12,
    },
    envelope: {
      attack: 0.001,
      decay: 0.14,
      sustain: 0.05,
      release: 0.08,
    },
    filterEnvelope: {
      attack: 0.001,
      decay: 0.12,
      sustain: 0.08,
      release: 0.06,
      baseFrequency: 450,
      octaves: 2,
    },
  },
  voiceArchitecture: {
    mode: 'monophonic',
    portamento: 0.01,
  },
  mix: {
    volume: -7,
    defaultSends: {
      reverb: 0.08,
      delay: 0.08,
    },
  },
  macros: [
    {
      macro: 'timbre',
      path: 'options.filter.frequency',
      min: 500,
      max: 3800,
      taper: 'exponential',
    },
    { macro: 'decay', path: 'options.envelope.decay', min: 0.05, max: 0.26 },
  ],
  tags: ['arp', 'pulse', 'mono', 'rhythmic', 'classic'],
  description:
    'MG-style pulse arp with snappy transient and dry, precise timing.',
}
