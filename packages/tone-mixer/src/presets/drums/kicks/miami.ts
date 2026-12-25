import type { InstrumentPreset } from '../../types.js'

/**
 * Punchy kick with a short click. Copy this one to write a new kick.
 */
export const kickMiami: InstrumentPreset = {
  id: 'drums.kick.miami',
  name: 'Miami Kick',
  category: 'drums',
  engine: 'MembraneSynth',
  options: {
    pitchDecay: 0.06,
    octaves: 6,
    envelope: {
      attack: 0.001,
      decay: 0.8,
      sustain: 0,
      release: 0.1,
    },
  },
  voiceArchitecture: {
    mode: 'monophonic',
  },
  mix: {
    volume: -6,
    defaultSends: {
      reverb: 0.12,
    },
    sidechain: {
      isSource: true,
    },
  },
  macros: [
    { macro: 'decay', path: 'options.envelope.decay', min: 0.4, max: 1.2 },
    { macro: 'timbre', path: 'options.octaves', min: 4, max: 8 },
    { macro: 'tension', path: 'options.pitchDecay', min: 0.03, max: 0.1 },
  ],
  tags: ['kick', 'drums', 'synthwave', 'miami'],
  description: 'Punchy synthwave kick with a short click and deep body.',
}
