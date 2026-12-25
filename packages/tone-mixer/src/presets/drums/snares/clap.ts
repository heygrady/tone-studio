import type { InstrumentPreset } from '../../types.js'

/**
 * Clap-style snare — layered noise burst with slightly longer attack
 * to simulate the flamming character of a hand clap.
 */
export const snareClap: InstrumentPreset = {
  id: 'drums.snare.clap',
  name: 'Clap Snare',
  category: 'drums',
  engine: 'NoiseSynth',
  options: {
    noise: {
      type: 'pink',
    },
    envelope: {
      attack: 0.005,
      decay: 0.18,
      sustain: 0,
      release: 0.08,
    },
  },
  voiceArchitecture: {
    mode: 'monophonic',
  },
  mix: {
    volume: -6,
    defaultSends: {
      reverb: 0.25,
    },
  },
  macros: [
    { macro: 'decay', path: 'options.envelope.decay', min: 0.1, max: 0.35 },
    { macro: 'color', path: 'options.envelope.attack', min: 0.002, max: 0.015 },
    {
      macro: 'tension',
      path: 'options.envelope.release',
      min: 0.03,
      max: 0.15,
    },
  ],
  tags: ['snare', 'drums', 'clap', 'gated-space', 'synthwave'],
  description:
    'Clap-like snare using pink noise with a slightly softened attack for flam character. Responds well to gated reverb on the send bus.',
}
