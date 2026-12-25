import type { InstrumentPreset } from '../types.js'

/**
 * Resonant glassy pad with sine oscillator and high-Q filter.
 *
 * Engine: PolySynth — polyphonic with 4-voice cap for atmosphere.
 * Role: Atmospheric harmonic ringing. Space effects via sends, no chain inserts.
 */
export const padGlass: InstrumentPreset = {
  id: 'pads.glass.resonant',
  name: 'Glass Pad',
  category: 'pads',
  engine: 'PolySynth',
  options: {
    oscillator: {
      type: 'sine',
    },
    filter: {
      type: 'lowpass',
      frequency: 2000,
      Q: 6,
      rolloff: -12,
    },
    envelope: {
      attack: 0.25,
      decay: 0.4,
      sustain: 0.5,
      release: 1.5,
    },
    filterEnvelope: {
      attack: 0.25,
      decay: 0.3,
      sustain: 0.4,
      release: 1.2,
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
      reverb: 0.4,
      delay: 0.15,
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
      macro: 'color',
      path: 'options.filter.Q',
      min: 2,
      max: 12,
      taper: 'linear',
    },
  ],
  tags: ['glassy', 'resonant', 'bright', 'harmonic'],
  description:
    'Resonant glassy pad with sine oscillator and high-Q filter for harmonic ringing character.',
}
