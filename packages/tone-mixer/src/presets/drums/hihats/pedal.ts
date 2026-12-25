import type { InstrumentPreset } from '../../types.js'

/**
 * Pedal hihat — muted character with very short decay, simulating
 * a foot-controlled hat. Uses MetalSynth with a high-pass chain insert.
 */
export const hihatPedal: InstrumentPreset = {
  id: 'drums.hihat.pedal',
  name: 'Pedal Hihat',
  category: 'drums',
  engine: 'MetalSynth',
  options: {
    frequency: 350,
    harmonicity: 5.1,
    modulationIndex: 24,
    resonance: 3500,
    octaves: 1.2,
    envelope: {
      attack: 0.001,
      decay: 0.05,
      release: 0.01,
    },
  },
  chain: [
    {
      type: 'filter',
      options: {
        type: 'highpass',
        frequency: 4000,
        Q: 0.5,
      },
    },
  ],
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
    { macro: 'decay', path: 'options.envelope.decay', min: 0.02, max: 0.1 },
    // Chain-indexed macro path: targets the highpass insert defined in chain[0].
    { macro: 'color', path: 'chain.0.options.frequency', min: 2500, max: 6000 },
    {
      macro: 'timbre',
      path: 'options.modulationIndex',
      min: 12,
      max: 36,
    },
  ],
  tags: ['hihat', 'drums', 'pedal', 'muted', 'tight'],
  description:
    'Pedal hihat with muted, dampened character and very short decay. High-pass insert keeps the muted click focused; minimal reverb send preserves dryness.',
}
