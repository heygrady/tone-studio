import type { InstrumentPreset } from '../../types.js'

/**
 * FM-style kick with harmonic overtone character and snappy attack.
 */
export const kickFm: InstrumentPreset = {
  id: 'drums.kick.fm',
  name: 'FM Kick',
  category: 'drums',
  engine: 'MembraneSynth',
  options: {
    pitchDecay: 0.03,
    octaves: 8,
    envelope: {
      attack: 0.001,
      decay: 0.5,
      sustain: 0,
      release: 0.08,
    },
  },
  voiceArchitecture: {
    mode: 'monophonic',
  },
  mix: {
    volume: -6,
    defaultSends: {
      reverb: 0.08,
    },
    sidechain: {
      isSource: true,
    },
  },
  macros: [
    { macro: 'decay', path: 'options.envelope.decay', min: 0.2, max: 0.8 },
    { macro: 'timbre', path: 'options.octaves', min: 4, max: 8 },
    { macro: 'tension', path: 'options.pitchDecay', min: 0.01, max: 0.06 },
  ],
  tags: ['kick', 'drums', 'fm', 'harmonic', 'snappy'],
  description:
    'FM-character kick with wide pitch sweep for harmonic overtone richness.',
}
