import type { InstrumentPreset } from '../types.js'

/**
 * Lush JP-8 supersaw pad with fatsawtooth layering and heavy chorus.
 *
 * Engine: PolySynth — polyphonic with 6-voice cap for harmonic chords.
 * Role: Harmonic warmth layer. Space effects via sends, no chain inserts.
 */
export const padJpx8: InstrumentPreset = {
  id: 'pads.jpx8.supersaw',
  name: 'JPX-8 Pad',
  category: 'pads',
  engine: 'PolySynth',
  options: {
    oscillator: {
      type: 'fatsawtooth',
      count: 3,
      spread: 15,
    },
    filter: {
      type: 'lowpass',
      frequency: 2500,
      Q: 1,
      rolloff: -12,
    },
    envelope: {
      attack: 0.2,
      decay: 0.5,
      sustain: 0.7,
      release: 1.5,
    },
    filterEnvelope: {
      attack: 0.3,
      decay: 0.4,
      sustain: 0.5,
      release: 1.0,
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
      reverb: 0.3,
      chorus: 0.35,
    },
  },
  macros: [
    {
      macro: 'timbre',
      path: 'options.filter.frequency',
      min: 400,
      max: 5000,
      taper: 'exponential',
    },
    {
      macro: 'tension',
      path: 'options.oscillator.spread',
      min: 5,
      max: 30,
      taper: 'linear',
    },
    {
      macro: 'space',
      path: 'mix.defaultSends.chorus',
      min: 0.1,
      max: 0.6,
      taper: 'linear',
    },
  ],
  tags: ['lush', 'supersaw', 'jpx8', 'analog', 'jupiter'],
  description:
    'Lush JP-8 supersaw pad with fatsawtooth layering, heavy chorus, and reverb sends.',
}
