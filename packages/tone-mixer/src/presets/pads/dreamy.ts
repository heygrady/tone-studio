import type { InstrumentPreset } from '../types.js'

/**
 * Soft floating pad with triangle oscillator and slow attack.
 *
 * Engine: PolySynth — polyphonic with 4-voice cap for motion textures.
 * Role: Ambient background layer. Space effects via sends, no chain inserts.
 */
export const padDreamy: InstrumentPreset = {
  id: 'pads.dreamy.soft',
  name: 'Dreamy Pad',
  category: 'pads',
  engine: 'PolySynth',
  options: {
    oscillator: {
      type: 'triangle',
      detune: 8,
    },
    filter: {
      type: 'lowpass',
      frequency: 1800,
      rolloff: -12,
    },
    envelope: {
      attack: 0.5,
      decay: 0.6,
      sustain: 0.6,
      release: 2.0,
    },
    filterEnvelope: {
      attack: 0.5,
      decay: 0.5,
      sustain: 0.4,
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
      reverb: 0.5,
      delay: 0.2,
    },
  },
  macros: [
    {
      macro: 'timbre',
      path: 'options.filter.frequency',
      min: 300,
      max: 4000,
      taper: 'exponential',
    },
    {
      macro: 'expression',
      path: 'options.envelope.attack',
      min: 0.1,
      max: 1.0,
      taper: 'logarithmic',
    },
  ],
  tags: ['soft', 'ambient', 'dreamy'],
  description:
    'Soft floating pad with triangle oscillator, slow attack, and deep reverb/delay sends.',
}
