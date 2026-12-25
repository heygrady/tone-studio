import type { InstrumentPreset } from '../../types.js'

/**
 * Closed hihat — tight, bright metallic character with fast decay.
 * Uses MetalSynth with a high-pass chain insert for upper-register clarity.
 *
 * All three hihat variants (closed/open/pedal) share base harmonicity and
 * octaves values for a consistent metallic timbre family. Differentiation
 * comes from envelope decay, highpass cutoff, and resonance — matching how
 * real hihats share the same cymbal but vary by strike and damping technique.
 */
export const hihatClosed: InstrumentPreset = {
  id: 'drums.hihat.closed',
  name: 'Closed Hihat',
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
      decay: 0.08,
      release: 0.01,
    },
  },
  chain: [
    {
      type: 'filter',
      options: {
        type: 'highpass',
        frequency: 5000,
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
      reverb: 0.08,
    },
  },
  macros: [
    { macro: 'decay', path: 'options.envelope.decay', min: 0.03, max: 0.15 },
    // Chain-indexed macro path: targets the highpass insert defined in chain[0].
    { macro: 'color', path: 'chain.0.options.frequency', min: 3000, max: 8000 },
    {
      macro: 'timbre',
      path: 'options.modulationIndex',
      min: 16,
      max: 48,
    },
  ],
  tags: ['hihat', 'drums', 'closed', 'bright', 'tight'],
  description:
    'Tight closed hihat with fast decay and high-pass filter for brightness management. High-pass insert keeps the sound focused in the upper register.',
}
