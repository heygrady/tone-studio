import type { InstrumentPreset } from '../types.js'

/**
 * Soft rave-style PWM pad with detuned pulse oscillator.
 *
 * Engine: PolySynth — polyphonic with 4-voice cap for motion layers.
 * Role: Motion texture layer. Space effects via sends, no chain inserts.
 */
export const padAlpha: InstrumentPreset = {
  id: 'pads.alpha.hoover',
  name: 'Alpha Pad',
  category: 'pads',
  engine: 'PolySynth',
  options: {
    oscillator: {
      type: 'pulse',
      width: 0.35,
    },
    filter: {
      type: 'lowpass',
      frequency: 2000,
      Q: 2.5,
      rolloff: -12,
    },
    envelope: {
      attack: 0.15,
      decay: 0.4,
      sustain: 0.5,
      release: 1.0,
    },
    filterEnvelope: {
      attack: 0.2,
      decay: 0.3,
      sustain: 0.4,
      release: 0.8,
      baseFrequency: 300,
      octaves: 2,
    },
  },
  voiceArchitecture: {
    mode: 'polyphonic',
    maxVoices: 4,
  },
  mix: {
    volume: -8,
    defaultSends: {
      reverb: 0.3,
      chorus: 0.2,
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
      macro: 'color',
      path: 'options.oscillator.width',
      min: 0.1,
      max: 0.5,
      taper: 'linear',
    },
  ],
  tags: ['rave', 'pwm', 'hoover', 'motion'],
  description:
    'Soft rave-style PWM pad with detuned pulse oscillator and reverb/chorus sends.',
}
