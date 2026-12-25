import type { InstrumentPreset } from '../types.js'

/**
 * Clean digital-style pad with square oscillator emulating the Roland SH-101.
 *
 * Engine: PolySynth — polyphonic with 4-voice cap for lighter digital voicing.
 * Role: Motion/atmosphere layer. Space effects via sends, no chain inserts.
 */
export const padSh101: InstrumentPreset = {
  id: 'pads.sh101.clean',
  name: 'SH-101 Pad',
  category: 'pads',
  engine: 'PolySynth',
  options: {
    oscillator: {
      type: 'square',
    },
    filter: {
      type: 'lowpass',
      frequency: 2500,
      Q: 1,
      rolloff: -12,
    },
    envelope: {
      attack: 0.15,
      decay: 0.3,
      sustain: 0.7,
      release: 1.0,
    },
    filterEnvelope: {
      attack: 0.2,
      decay: 0.3,
      sustain: 0.5,
      release: 0.8,
      baseFrequency: 400,
      octaves: 2,
    },
  },
  voiceArchitecture: {
    mode: 'polyphonic',
    maxVoices: 4,
  },
  mix: {
    volume: -10,
    defaultSends: {
      reverb: 0.25,
      chorus: 0.15,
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
      macro: 'decay',
      path: 'options.envelope.release',
      min: 0.3,
      max: 2.0,
      taper: 'linear',
    },
  ],
  tags: ['clean', 'digital', 'sh101', 'square'],
  description:
    'Clean digital-style pad with square oscillator emulating the Roland SH-101 character.',
}
