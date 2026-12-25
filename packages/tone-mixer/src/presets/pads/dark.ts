import type { InstrumentPreset } from '../types.js'

/**
 * Deep ominous pad with sawtooth oscillator and low filter cutoff.
 *
 * Engine: PolySynth — polyphonic with 6-voice cap for harmonic chords.
 * Role: Harmonic warmth layer. Space effects via sends, no chain inserts.
 */
export const padDark: InstrumentPreset = {
  id: 'pads.dark.ominous',
  name: 'Dark Pad',
  category: 'pads',
  engine: 'PolySynth',
  options: {
    oscillator: {
      type: 'sawtooth',
    },
    filter: {
      type: 'lowpass',
      frequency: 900,
      Q: 2,
      rolloff: -12,
    },
    envelope: {
      attack: 0.4,
      decay: 0.6,
      sustain: 0.7,
      release: 1.8,
    },
    filterEnvelope: {
      attack: 0.4,
      decay: 0.5,
      sustain: 0.4,
      release: 1.5,
      baseFrequency: 200,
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
      reverb: 0.35,
      chorus: 0.2,
    },
  },
  macros: [
    {
      macro: 'timbre',
      path: 'options.filter.frequency',
      min: 200,
      max: 3000,
      taper: 'exponential',
    },
    {
      macro: 'tension',
      path: 'options.filter.Q',
      min: 1,
      max: 8,
      taper: 'linear',
    },
  ],
  tags: ['dark', 'ominous', 'deep', 'warm'],
  description:
    'Deep ominous pad with sawtooth oscillator, low filter cutoff, and reverb/chorus sends for brooding warmth.',
}
