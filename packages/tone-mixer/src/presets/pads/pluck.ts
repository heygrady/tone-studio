import type { InstrumentPreset } from '../types.js'

/**
 * Percussive attack pad with triangle oscillator for clean polyphonic pluck textures.
 *
 * Engine: PolySynth — polyphonic with 4-voice cap for motion layers.
 * Role: Motion percussive layer. Space effects via sends, no chain inserts.
 */
export const padPluck: InstrumentPreset = {
  id: 'pads.pluck.attack',
  name: 'Pluck Pad',
  category: 'pads',
  engine: 'PolySynth',
  options: {
    oscillator: {
      type: 'triangle',
    },
    filter: {
      type: 'lowpass',
      frequency: 3200,
      Q: 0.85,
      rolloff: -12,
    },
    envelope: {
      attack: 0.003,
      decay: 0.24,
      sustain: 0.16,
      release: 0.32,
    },
    filterEnvelope: {
      attack: 0.003,
      decay: 0.2,
      sustain: 0.18,
      release: 0.26,
      baseFrequency: 550,
      octaves: 1.8,
    },
  },
  voiceArchitecture: {
    mode: 'polyphonic',
    maxVoices: 4,
  },
  mix: {
    volume: -7,
    defaultSends: {
      reverb: 0.2,
      delay: 0.1,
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
      path: 'options.envelope.decay',
      min: 0.05,
      max: 0.5,
      taper: 'linear',
    },
  ],
  tags: ['pluck', 'percussive', 'attack', 'clean'],
  description:
    'Percussive attack pad with triangle oscillator and fast envelope for clean polyphonic pluck textures.',
}
