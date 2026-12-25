import type { InstrumentPreset } from '../../types.js'

/**
 * Open hihat — longer decay with shimmering metallic sustain.
 * Uses MetalSynth with a high-pass chain insert for brightness control.
 */
export const hihatOpen: InstrumentPreset = {
  id: 'drums.hihat.open',
  name: 'Open Hihat',
  category: 'drums',
  engine: 'MetalSynth',
  options: {
    frequency: 400,
    harmonicity: 5.1,
    modulationIndex: 32,
    resonance: 4000,
    octaves: 1.5,
    envelope: {
      attack: 0.001,
      decay: 0.5,
      release: 0.08,
    },
  },
  chain: [
    {
      type: 'filter',
      options: {
        type: 'highpass',
        frequency: 4500,
        Q: 0.7,
      },
    },
  ],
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
    { macro: 'decay', path: 'options.envelope.decay', min: 0.3, max: 0.8 },
    // Chain-indexed macro path: targets the highpass insert defined in chain[0].
    { macro: 'color', path: 'chain.0.options.frequency', min: 3000, max: 7000 },
    {
      macro: 'timbre',
      path: 'options.modulationIndex',
      min: 16,
      max: 48,
    },
  ],
  tags: ['hihat', 'drums', 'open', 'bright', 'shimmer'],
  description:
    'Open hihat with extended decay and shimmering sustain. High-pass insert manages brightness; moderate reverb send adds spatial depth.',
}
