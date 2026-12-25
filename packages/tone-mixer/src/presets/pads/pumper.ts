import type { InstrumentPreset } from '../types.js'

/**
 * Sidechain-style pumping pad with envelope-driven breathing effect.
 *
 * Engine: PolySynth — polyphonic with 4-voice cap for motion layers.
 * Role: Motion texture layer. Envelope shape simulates sidechain pumping.
 * Runtime volume automation enhances the effect.
 * Space effects via sends, no chain inserts.
 */
export const padPumper: InstrumentPreset = {
  id: 'pads.pumper.duck',
  name: 'Pumper Pad',
  category: 'pads',
  engine: 'PolySynth',
  options: {
    oscillator: {
      type: 'sawtooth',
    },
    filter: {
      type: 'lowpass',
      frequency: 2000,
      Q: 2,
      rolloff: -12,
    },
    envelope: {
      attack: 0.05,
      decay: 0.3,
      sustain: 0.5,
      release: 0.8,
    },
    filterEnvelope: {
      attack: 0.05,
      decay: 0.2,
      sustain: 0.4,
      release: 0.6,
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
      reverb: 0.35,
      chorus: 0.15,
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
      path: 'mix.defaultSends.reverb',
      min: 0.1,
      max: 0.6,
      taper: 'linear',
    },
  ],
  tags: ['pumper', 'sidechain', 'motion', 'breathing'],
  description:
    'Sidechain-style pumping pad with envelope-driven breathing effect and reverb/chorus sends.',
}
