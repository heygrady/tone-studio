import type { InstrumentPreset } from '../types.js'

/**
 * Hard-chopping trance-gate pad with fast attack and short release.
 *
 * Engine: PolySynth — polyphonic with 4-voice cap for motion layers.
 * Role: Motion rhythmic layer. Short release and fast attack enable
 * trance-gate effect when driven by rhythmic trigger patterns.
 * Space effects via sends, no chain inserts.
 */
export const padGated: InstrumentPreset = {
  id: 'pads.gated.chop',
  name: 'Gated Pad',
  category: 'pads',
  engine: 'PolySynth',
  options: {
    oscillator: {
      type: 'sawtooth',
    },
    filter: {
      type: 'lowpass',
      frequency: 2500,
      Q: 2,
      rolloff: -12,
    },
    envelope: {
      attack: 0.005,
      decay: 0.15,
      sustain: 0.4,
      release: 0.3,
    },
    filterEnvelope: {
      attack: 0.01,
      decay: 0.1,
      sustain: 0.3,
      release: 0.2,
      baseFrequency: 400,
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
      reverb: 0.2,
      delay: 0.15,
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
      min: 0.05,
      max: 0.8,
      taper: 'linear',
    },
  ],
  tags: ['gated', 'chop', 'rhythmic', 'trance'],
  description:
    'Hard-chopping trance-gate pad with fast attack, short release, and reverb/delay sends.',
}
