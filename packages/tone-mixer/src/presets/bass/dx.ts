import type { InstrumentPreset } from '../types.js'

/**
 * Metallic FM bass inspired by Yamaha DX7 bass patches.
 *
 * Engine: FMSynth — monophonic, no portamento (DX bass is precise).
 * Role: Bright metallic bass, sidechain target for kick ducking.
 *
 * Uses integer `harmonicity` for musical FM ratios. Non-integer values
 * create inharmonic dissonance that sounds noisy rather than metallic.
 */
export const bassDx: InstrumentPreset = {
  id: 'bass.dx.metallic',
  name: 'DX Bass',
  category: 'bass',
  engine: 'FMSynth',
  options: {
    harmonicity: 2,
    modulationIndex: 2,
    envelope: {
      attack: 0.005,
      decay: 0.35,
      sustain: 0.4,
      release: 0.1,
    },
    modulationEnvelope: {
      attack: 0.01,
      decay: 0.2,
      sustain: 0.3,
      release: 0.1,
    },
  },
  voiceArchitecture: {
    mode: 'monophonic',
  },
  mix: {
    volume: -6,
    sidechain: {
      isTarget: true,
    },
  },
  macros: [
    {
      macro: 'timbre',
      path: 'options.modulationIndex',
      min: 0.5,
      max: 8,
      taper: 'exponential',
    },
    {
      macro: 'decay',
      path: 'options.envelope.decay',
      min: 0.05,
      max: 0.8,
      taper: 'linear',
    },
  ],
  tags: ['bass', 'digital', 'fm', 'metallic'],
  description:
    'Metallic FM bass with bright bell-like harmonics. Integer harmonicity ratio for musical, glassy character.',
}
