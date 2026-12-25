import type { InstrumentPreset } from '../types.js'

/**
 * Classic Juno-style pluck arp with fast filter snap and gentle chorus send.
 */
export const arpJunoPluck: InstrumentPreset = {
  id: 'arps.juno.pluck',
  name: 'Arp Juno Pluck',
  category: 'arps',
  engine: 'MonoSynth',
  options: {
    oscillator: {
      type: 'sawtooth',
    },
    filter: {
      type: 'lowpass',
      frequency: 2600,
      Q: 1.1,
      rolloff: -12,
    },
    envelope: {
      attack: 0.003,
      decay: 0.2,
      sustain: 0.1,
      release: 0.12,
    },
    filterEnvelope: {
      attack: 0.002,
      decay: 0.18,
      sustain: 0.12,
      release: 0.1,
      baseFrequency: 500,
      octaves: 2.2,
    },
  },
  voiceArchitecture: {
    mode: 'monophonic',
    portamento: 0.015,
  },
  mix: {
    volume: -8,
    defaultSends: {
      chorus: 0.22,
      reverb: 0.12,
      delay: 0.1,
    },
  },
  macros: [
    {
      macro: 'timbre',
      path: 'options.filter.frequency',
      min: 600,
      max: 4500,
      taper: 'exponential',
    },
    { macro: 'decay', path: 'options.envelope.decay', min: 0.08, max: 0.35 },
  ],
  tags: ['arp', 'juno', 'pluck', 'synthwave', 'classic'],
  description:
    'Juno-inspired pluck arp with quick filter contour and subtle stereo width.',
}
