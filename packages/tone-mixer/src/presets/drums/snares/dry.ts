import type { InstrumentPreset } from '../../types.js'

/**
 * Tight, dry snare — minimal sustain and nearly zero reverb send.
 */
export const snareDry: InstrumentPreset = {
  id: 'drums.snare.dry',
  name: 'Dry Snare',
  category: 'drums',
  engine: 'NoiseSynth',
  options: {
    noise: {
      type: 'white',
    },
    envelope: {
      attack: 0.001,
      decay: 0.12,
      sustain: 0,
      release: 0.02,
    },
  },
  voiceArchitecture: {
    mode: 'monophonic',
  },
  mix: {
    volume: -6,
    defaultSends: {
      reverb: 0.05,
    },
  },
  macros: [
    { macro: 'decay', path: 'options.envelope.decay', min: 0.05, max: 0.25 },
    {
      macro: 'tension',
      path: 'options.envelope.release',
      min: 0.01,
      max: 0.05,
    },
  ],
  tags: ['snare', 'drums', 'dry', 'tight', 'minimal'],
  description:
    'Tight, dry snare with minimal sustain and near-zero space. Best used without additional reverb for upfront, punchy grooves.',
}
