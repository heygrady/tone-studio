import type { InstrumentPreset } from '../types.js'

/**
 * FM bell lead with bright harmonics and percussive decay.
 *
 * Engine: FMSynth — monophonic, no portamento for clean percussive bell tones.
 * Role: Melodic accent voice. High harmonicity and modulationIndex for shimmer.
 */
export const leadBells: InstrumentPreset = {
  id: 'leads.bells.fm',
  name: 'FM Bells',
  category: 'leads',
  engine: 'FMSynth',
  options: {
    harmonicity: 3,
    modulationIndex: 10,
    oscillator: {
      type: 'sine',
    },
    modulation: {
      type: 'square',
    },
    envelope: {
      attack: 0.005,
      decay: 0.6,
      sustain: 0.1,
      release: 0.4,
    },
    modulationEnvelope: {
      attack: 0.01,
      decay: 0.3,
      sustain: 0.2,
      release: 0.3,
    },
  },
  voiceArchitecture: {
    mode: 'monophonic',
  },
  mix: {
    volume: -6,
    defaultSends: {
      reverb: 0.4,
      delay: 0.2,
    },
  },
  macros: [
    {
      macro: 'timbre',
      path: 'options.modulationIndex',
      min: 2,
      max: 20,
      taper: 'exponential',
    },
    {
      macro: 'expression',
      path: 'options.envelope.decay',
      min: 0.1,
      max: 1.5,
      taper: 'logarithmic',
    },
    {
      macro: 'decay',
      path: 'options.envelope.release',
      min: 0.05,
      max: 0.8,
      taper: 'logarithmic',
    },
  ],
  tags: ['lead', 'bells', 'fm', 'percussive', 'bright'],
  description:
    'FM bell lead with bright harmonics, percussive decay, and expressive modulation macros.',
}
