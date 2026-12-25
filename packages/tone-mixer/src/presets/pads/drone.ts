import type { InstrumentPreset } from '../types.js'

/**
 * Sustained ambient drone with sine oscillator and very long release.
 *
 * Engine: PolySynth — polyphonic with 4-voice cap for atmosphere.
 * Role: Deep ambient foundation. Space effects via sends, no chain inserts.
 */
export const padDrone: InstrumentPreset = {
  id: 'pads.drone.sustain',
  name: 'Drone Pad',
  category: 'pads',
  engine: 'PolySynth',
  options: {
    oscillator: {
      type: 'sine',
    },
    filter: {
      type: 'lowpass',
      frequency: 1000,
      Q: 1,
      rolloff: -12,
    },
    envelope: {
      attack: 0.7,
      decay: 0.3,
      sustain: 0.85,
      release: 3.5,
    },
    filterEnvelope: {
      attack: 0.7,
      decay: 0.3,
      sustain: 0.5,
      release: 3.0,
      baseFrequency: 200,
      octaves: 1.5,
    },
  },
  voiceArchitecture: {
    mode: 'polyphonic',
    maxVoices: 4,
  },
  mix: {
    volume: -12,
    defaultSends: {
      reverb: 0.5,
      chorus: 0.15,
    },
  },
  macros: [
    {
      macro: 'space',
      path: 'mix.defaultSends.reverb',
      min: 0.2,
      max: 0.8,
      taper: 'linear',
    },
    {
      macro: 'timbre',
      path: 'options.filter.frequency',
      min: 200,
      max: 2000,
      taper: 'exponential',
    },
  ],
  tags: ['drone', 'ambient', 'sustained', 'atmospheric'],
  description:
    'Sustained ambient drone pad with sine oscillator, very long release, and reverb/chorus sends.',
}
