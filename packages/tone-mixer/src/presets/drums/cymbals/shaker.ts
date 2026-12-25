import type { InstrumentPreset } from '../../types.js'

/**
 * Shaker — granular noise texture with fast rhythmic attack,
 * using NoiseSynth with a high-pass chain insert for upper-register focus.
 *
 * Macro axes diverge from crash/ride (decay/color/timbre): NoiseSynth
 * lacks modulationIndex, so the third axis uses tension → envelope.release
 * instead of timbre → modulationIndex. Same pattern as snare-vs-kick
 * axis divergence driven by engine parameter differences.
 */
export const cymbalShaker: InstrumentPreset = {
  id: 'drums.cymbal.shaker',
  name: 'Shaker',
  category: 'drums',
  engine: 'NoiseSynth',
  options: {
    noise: {
      type: 'pink',
    },
    envelope: {
      attack: 0.002,
      decay: 0.06,
      sustain: 0,
      release: 0.02,
    },
  },
  chain: [
    {
      type: 'filter',
      options: {
        type: 'highpass',
        frequency: 6000,
        Q: 0.8,
      },
    },
  ],
  voiceArchitecture: {
    mode: 'monophonic',
  },
  mix: {
    volume: -6,
    pan: 0.15,
    defaultSends: {
      reverb: 0.1,
    },
  },
  macros: [
    { macro: 'decay', path: 'options.envelope.decay', min: 0.03, max: 0.12 },
    // Chain-indexed macro path: targets the highpass insert defined in chain[0].
    { macro: 'color', path: 'chain.0.options.frequency', min: 4000, max: 9000 },
    {
      macro: 'tension',
      path: 'options.envelope.release',
      min: 0.01,
      max: 0.05,
    },
  ],
  tags: ['cymbal', 'drums', 'shaker', 'percussion', 'texture', 'granular'],
  description:
    'Granular shaker with rhythmic noise texture. High-pass insert focuses the sound in the upper register; slight right pan for subtle width.',
}
