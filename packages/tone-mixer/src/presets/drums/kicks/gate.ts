import type { InstrumentPreset } from '../../types.js'

/**
 * Gated kick with abrupt cutoff for tightly-controlled rhythmic patterns.
 */
export const kickGate: InstrumentPreset = {
  id: 'drums.kick.gate',
  name: 'Gate Kick',
  category: 'drums',
  engine: 'MembraneSynth',
  options: {
    pitchDecay: 0.04,
    octaves: 5,
    envelope: {
      attack: 0.001,
      decay: 0.2,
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
      reverb: 0.1,
    },
    sidechain: {
      isSource: true,
    },
  },
  macros: [
    { macro: 'decay', path: 'options.envelope.decay', min: 0.08, max: 0.4 },
    { macro: 'timbre', path: 'options.octaves', min: 3, max: 7 },
    { macro: 'tension', path: 'options.pitchDecay', min: 0.02, max: 0.06 },
  ],
  tags: ['kick', 'drums', 'gate', 'gated', 'tight'],
  description:
    'Gated kick with hard cutoff envelope for precise rhythmic placement.',
}
