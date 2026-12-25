import type { InstrumentPreset } from '../types.js'

/**
 * Lush harmonic choir pad with sawtooth and heavy chorus.
 *
 * Engine: PolySynth — polyphonic with 6-voice cap for harmonic chords.
 * Role: Harmonic choir layer. Space effects via sends, no chain inserts.
 */
export const padChoir: InstrumentPreset = {
  id: 'pads.choir.lush',
  name: 'Choir Pad',
  category: 'pads',
  engine: 'PolySynth',
  options: {
    oscillator: {
      type: 'sawtooth',
    },
    filter: {
      type: 'lowpass',
      frequency: 2000,
      Q: 1,
      rolloff: -12,
    },
    envelope: {
      attack: 0.5,
      decay: 0.4,
      sustain: 0.7,
      release: 2.0,
    },
    filterEnvelope: {
      attack: 0.5,
      decay: 0.4,
      sustain: 0.5,
      release: 1.5,
      baseFrequency: 400,
      octaves: 2,
    },
  },
  voiceArchitecture: {
    mode: 'polyphonic',
    maxVoices: 6,
  },
  mix: {
    volume: -8,
    defaultSends: {
      reverb: 0.4,
      chorus: 0.35,
    },
  },
  macros: [
    {
      macro: 'timbre',
      path: 'options.filter.frequency',
      min: 400,
      max: 4000,
      taper: 'exponential',
    },
    {
      macro: 'space',
      path: 'mix.defaultSends.chorus',
      min: 0.1,
      max: 0.6,
      taper: 'linear',
    },
    {
      macro: 'decay',
      path: 'options.envelope.release',
      min: 0.5,
      max: 3.0,
      taper: 'linear',
    },
  ],
  tags: ['choir', 'lush', 'harmonic', 'wide'],
  description:
    'Lush harmonic choir pad with sawtooth oscillator and heavy chorus send for wide, rich character.',
}
