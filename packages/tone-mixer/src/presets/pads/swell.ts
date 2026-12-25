import type { InstrumentPreset } from '../types.js'

/**
 * Envelope-driven swelling pad with slow attack for builds and transitions.
 *
 * Engine: PolySynth — polyphonic with 4-voice cap for motion layers.
 * Role: Motion atmospheric layer. Very slow attack creates rising swell
 * character. Space effects via sends, no chain inserts.
 */
export const padSwell: InstrumentPreset = {
  id: 'pads.swell.rise',
  name: 'Swell Pad',
  category: 'pads',
  engine: 'PolySynth',
  options: {
    oscillator: {
      type: 'triangle',
    },
    filter: {
      type: 'lowpass',
      frequency: 1800,
      Q: 1,
      rolloff: -12,
    },
    envelope: {
      attack: 1.0,
      decay: 0.6,
      sustain: 0.7,
      release: 2.0,
    },
    filterEnvelope: {
      attack: 1.0,
      decay: 0.5,
      sustain: 0.5,
      release: 1.5,
      baseFrequency: 300,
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
      reverb: 0.45,
      delay: 0.2,
    },
  },
  macros: [
    {
      macro: 'expression',
      path: 'options.envelope.attack',
      min: 0.3,
      max: 2.0,
      taper: 'linear',
    },
    {
      macro: 'timbre',
      path: 'options.filter.frequency',
      min: 300,
      max: 4000,
      taper: 'exponential',
    },
  ],
  tags: ['swell', 'rising', 'build', 'atmospheric'],
  description:
    'Envelope-driven swelling pad with slow attack, rising character, and reverb/delay sends.',
}
