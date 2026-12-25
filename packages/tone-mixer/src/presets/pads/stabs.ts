import type { InstrumentPreset } from '../types.js'

/**
 * Short rhythmic stab pad with sawtooth and very fast envelope for choppy textures.
 *
 * Engine: PolySynth — polyphonic with 4-voice cap for motion layers.
 * Role: Motion rhythmic layer. Space effects via sends, no chain inserts.
 */
export const padStabs: InstrumentPreset = {
  id: 'pads.stabs.short',
  name: 'Stabs Pad',
  category: 'pads',
  engine: 'PolySynth',
  options: {
    oscillator: {
      type: 'sawtooth',
    },
    filter: {
      type: 'lowpass',
      frequency: 4200,
      Q: 1.1,
      rolloff: -12,
    },
    envelope: {
      attack: 0.002,
      decay: 0.16,
      sustain: 0.12,
      release: 0.18,
    },
    filterEnvelope: {
      attack: 0.002,
      decay: 0.12,
      sustain: 0.18,
      release: 0.14,
      baseFrequency: 700,
      octaves: 2.2,
    },
  },
  voiceArchitecture: {
    mode: 'polyphonic',
    maxVoices: 4,
  },
  mix: {
    volume: -6,
    defaultSends: {
      reverb: 0.16,
      delay: 0.1,
    },
  },
  macros: [
    {
      macro: 'timbre',
      path: 'options.filter.frequency',
      min: 500,
      max: 6000,
      taper: 'exponential',
    },
    {
      macro: 'decay',
      path: 'options.envelope.release',
      min: 0.05,
      max: 0.4,
      taper: 'linear',
    },
  ],
  tags: ['stabs', 'short', 'rhythmic', 'choppy'],
  description:
    'Short rhythmic stab pad with sawtooth oscillator and very fast envelope for choppy textures.',
}
