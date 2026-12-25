import type { InstrumentPreset } from '../types.js'

/**
 * Soft tape-style chillwave arp with rounded transient and warm tail.
 */
export const arpTapeSoft: InstrumentPreset = {
  id: 'arps.tape.soft',
  name: 'Arp Tape Soft',
  category: 'arps',
  engine: 'MonoSynth',
  options: {
    oscillator: {
      type: 'triangle',
    },
    filter: {
      type: 'lowpass',
      frequency: 1400,
      Q: 0.7,
      rolloff: -12,
    },
    envelope: {
      attack: 0.01,
      decay: 0.28,
      sustain: 0.2,
      release: 0.24,
    },
    filterEnvelope: {
      attack: 0.01,
      decay: 0.2,
      sustain: 0.18,
      release: 0.2,
      baseFrequency: 240,
      octaves: 1.6,
    },
  },
  voiceArchitecture: {
    mode: 'monophonic',
    portamento: 0.02,
  },
  mix: {
    volume: -10,
    defaultSends: {
      chorus: 0.22,
      reverb: 0.2,
      delay: 0.1,
    },
  },
  macros: [
    {
      macro: 'timbre',
      path: 'options.filter.frequency',
      min: 300,
      max: 2600,
      taper: 'exponential',
    },
    { macro: 'decay', path: 'options.envelope.release', min: 0.12, max: 0.5 },
  ],
  tags: ['arp', 'tape', 'soft', 'chillwave', 'warm'],
  description:
    'Soft tape-leaning arp with rounded attack and warm ambience for chillwave textures.',
}
