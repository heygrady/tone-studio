import type { InstrumentPreset } from '../types.js'

/**
 * Textural evolving pad with triangle oscillator and slight detune.
 *
 * Engine: PolySynth — polyphonic with 4-voice cap for atmosphere.
 * Role: Ambient texture layer. Space effects via sends, no chain inserts.
 */
export const padRain: InstrumentPreset = {
  id: 'pads.rain.textural',
  name: 'Rain Pad',
  category: 'pads',
  engine: 'PolySynth',
  options: {
    oscillator: {
      type: 'triangle',
      detune: 5,
    },
    filter: {
      type: 'lowpass',
      frequency: 1600,
      Q: 1,
      rolloff: -12,
    },
    envelope: {
      attack: 0.3,
      decay: 0.5,
      sustain: 0.5,
      release: 2.0,
    },
    filterEnvelope: {
      attack: 0.3,
      decay: 0.4,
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
      max: 3500,
      taper: 'exponential',
    },
    {
      macro: 'space',
      path: 'mix.defaultSends.reverb',
      min: 0.2,
      max: 0.8,
      taper: 'linear',
    },
  ],
  tags: ['ambient', 'textural', 'rain', 'evolving'],
  description:
    'Textural evolving pad with triangle oscillator, slight detune, and reverb/delay sends.',
}
