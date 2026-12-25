import type { InstrumentPreset } from '../../types.js'

/**
 * Rim click — very short, bright noise burst with minimal body.
 * Designed as an accent or ghost-note layer alongside a primary snare.
 */
export const snareRim: InstrumentPreset = {
  id: 'drums.snare.rim',
  name: 'Rim Snare',
  category: 'drums',
  engine: 'NoiseSynth',
  options: {
    noise: {
      type: 'white',
    },
    envelope: {
      attack: 0.001,
      decay: 0.05,
      sustain: 0,
      release: 0.01,
    },
  },
  voiceArchitecture: {
    mode: 'monophonic',
  },
  mix: {
    volume: -6,
    defaultSends: {
      reverb: 0.15,
    },
  },
  macros: [
    { macro: 'decay', path: 'options.envelope.decay', min: 0.02, max: 0.1 },
    {
      macro: 'tension',
      path: 'options.envelope.release',
      min: 0.005,
      max: 0.03,
    },
  ],
  tags: ['snare', 'drums', 'rim', 'click', 'accent', 'bright'],
  description:
    'Short, bright rim click with percussive attack and minimal body. Useful as a ghost-note accent alongside a primary snare voice.',
}
