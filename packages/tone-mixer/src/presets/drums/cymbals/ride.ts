import type { InstrumentPreset } from '../../types.js'

/**
 * Ride cymbal — metallic bell-like sustain with controlled decay.
 * Uses MetalSynth with a high-pass chain insert for clarity.
 */
export const cymbalRide: InstrumentPreset = {
  id: 'drums.cymbal.ride',
  name: 'Ride Cymbal',
  category: 'drums',
  engine: 'MetalSynth',
  options: {
    frequency: 450,
    harmonicity: 5.1,
    modulationIndex: 28,
    resonance: 5500,
    octaves: 1,
    envelope: {
      attack: 0.001,
      decay: 0.6,
      release: 0.1,
    },
  },
  chain: [
    {
      type: 'filter',
      options: {
        type: 'highpass',
        frequency: 3500,
        Q: 0.5,
      },
    },
  ],
  voiceArchitecture: {
    mode: 'monophonic',
  },
  mix: {
    volume: -6,
    pan: 0.3,
    defaultSends: {
      reverb: 0.15,
    },
  },
  macros: [
    { macro: 'decay', path: 'options.envelope.decay', min: 0.3, max: 1.0 },
    // Chain-indexed macro path: targets the highpass insert defined in chain[0].
    { macro: 'color', path: 'chain.0.options.frequency', min: 2500, max: 5000 },
    {
      macro: 'timbre',
      path: 'options.modulationIndex',
      min: 16,
      max: 40,
    },
  ],
  tags: ['cymbal', 'drums', 'ride', 'bell', 'metallic'],
  description:
    'Bell-like ride cymbal with controlled metallic sustain. High-pass insert maintains clarity; panned slightly right for stereo width.',
}
