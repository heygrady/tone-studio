import type { InstrumentPreset } from '../types.js'

/**
 * SH-101 inspired acid-lite arp with moderate resonance and short glide.
 */
export const arpSh101AcidLite: InstrumentPreset = {
  id: 'arps.sh101.acidlite',
  name: 'Arp SH101 Acid Lite',
  category: 'arps',
  engine: 'MonoSynth',
  options: {
    oscillator: {
      type: 'sawtooth',
    },
    filter: {
      type: 'lowpass',
      frequency: 1800,
      Q: 2.3,
      rolloff: -24,
    },
    envelope: {
      attack: 0.002,
      decay: 0.16,
      sustain: 0.08,
      release: 0.11,
    },
    filterEnvelope: {
      attack: 0.002,
      decay: 0.14,
      sustain: 0.1,
      release: 0.08,
      baseFrequency: 280,
      octaves: 2.8,
    },
  },
  voiceArchitecture: {
    mode: 'monophonic',
    portamento: 0.03,
  },
  mix: {
    volume: -8,
    defaultSends: {
      delay: 0.12,
      reverb: 0.06,
    },
  },
  macros: [
    {
      macro: 'timbre',
      path: 'options.filter.frequency',
      min: 250,
      max: 3500,
      taper: 'exponential',
    },
    { macro: 'tension', path: 'options.filter.Q', min: 0.8, max: 4.5 },
  ],
  tags: ['arp', 'sh101', 'acid', 'mono', 'synthwave'],
  description:
    'SH-101 style acid-lite arp with snappy filter contour and subtle glide.',
}
