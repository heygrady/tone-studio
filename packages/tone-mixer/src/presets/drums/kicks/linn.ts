import type { InstrumentPreset } from '../../types.js'

/**
 * Classic Linn-style digital kick with tight punch and fast decay.
 */
export const kickLinn: InstrumentPreset = {
  id: 'drums.kick.linn',
  name: 'Linn Kick',
  category: 'drums',
  engine: 'MembraneSynth',
  options: {
    pitchDecay: 0.04,
    octaves: 4,
    envelope: {
      attack: 0.001,
      decay: 0.3,
      sustain: 0,
      release: 0.05,
    },
  },
  voiceArchitecture: {
    mode: 'monophonic',
  },
  mix: {
    volume: -6,
    defaultSends: {
      reverb: 0.05,
    },
    sidechain: {
      isSource: true,
    },
  },
  macros: [
    { macro: 'decay', path: 'options.envelope.decay', min: 0.1, max: 0.6 },
    { macro: 'timbre', path: 'options.octaves', min: 2, max: 6 },
    { macro: 'tension', path: 'options.pitchDecay', min: 0.02, max: 0.08 },
  ],
  tags: ['kick', 'drums', 'digital', 'linn', 'tight'],
  description:
    'Classic digital kick with tight punch and controlled decay, inspired by the LinnDrum.',
}
