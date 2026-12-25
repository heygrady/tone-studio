import type { InstrumentPreset } from '../../types.js'

/**
 * Crash cymbal — long shimmering metallic decay with wide frequency spread.
 * Uses MetalSynth with a high-pass chain insert to keep the low-end clean.
 */
export const cymbalCrash: InstrumentPreset = {
  id: 'drums.cymbal.crash',
  name: 'Crash Cymbal',
  category: 'drums',
  engine: 'MetalSynth',
  options: {
    frequency: 300,
    harmonicity: 5.1,
    modulationIndex: 40,
    resonance: 5000,
    octaves: 1.5,
    envelope: {
      attack: 0.001,
      decay: 1.5,
      release: 0.3,
    },
  },
  chain: [
    {
      type: 'filter',
      options: {
        type: 'highpass',
        frequency: 3000,
        Q: 0.5,
      },
    },
  ],
  voiceArchitecture: {
    mode: 'monophonic',
  },
  mix: {
    volume: -6,
    pan: -0.3,
    defaultSends: {
      reverb: 0.3,
    },
  },
  macros: [
    { macro: 'decay', path: 'options.envelope.decay', min: 0.8, max: 2.5 },
    // Chain-indexed macro path: targets the highpass insert defined in chain[0].
    { macro: 'color', path: 'chain.0.options.frequency', min: 2000, max: 5000 },
    {
      macro: 'timbre',
      path: 'options.modulationIndex',
      min: 24,
      max: 56,
    },
  ],
  tags: ['cymbal', 'drums', 'crash', 'shimmer', 'accent'],
  description:
    'Shimmering crash cymbal with long metallic decay. High-pass insert keeps low-end clean; generous reverb send adds spatial depth. Panned slightly left for width.',
}
