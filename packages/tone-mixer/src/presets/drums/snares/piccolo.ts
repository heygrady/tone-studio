import type { InstrumentPreset } from '../../types.js'

/**
 * High-pitched piccolo snare — bright, cutting character with
 * fast attack and moderate decay. Uses white noise filtered
 * through a high-pass character insert for upper-register presence.
 */
export const snarePiccolo: InstrumentPreset = {
  id: 'drums.snare.piccolo',
  name: 'Piccolo Snare',
  category: 'drums',
  engine: 'NoiseSynth',
  options: {
    noise: {
      type: 'white',
    },
    envelope: {
      attack: 0.001,
      decay: 0.15,
      sustain: 0,
      release: 0.04,
    },
  },
  chain: [
    {
      type: 'filter',
      options: {
        type: 'highpass',
        frequency: 2000,
        Q: 1.5,
      },
    },
  ],
  voiceArchitecture: {
    mode: 'monophonic',
  },
  mix: {
    volume: -6,
    defaultSends: {
      reverb: 0.2,
    },
  },
  macros: [
    { macro: 'decay', path: 'options.envelope.decay', min: 0.08, max: 0.3 },
    // Chain-indexed macro path: targets the highpass insert defined in chain[0].
    { macro: 'color', path: 'chain.0.options.frequency', min: 1200, max: 4000 },
    {
      macro: 'tension',
      path: 'options.envelope.release',
      min: 0.02,
      max: 0.08,
    },
  ],
  tags: ['snare', 'drums', 'piccolo', 'bright', 'cutting', 'gated-space'],
  description:
    'High-pitched piccolo snare with a cutting upper-register character. High-pass filter insert removes low-end mud; pairs well with gated reverb on the send bus.',
}
