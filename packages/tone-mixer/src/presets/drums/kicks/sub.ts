import type { InstrumentPreset } from '../../types.js'

/**
 * Deep subwoofer kick — pure low-end sine body with minimal pitch sweep.
 */
export const kickSub: InstrumentPreset = {
  id: 'drums.kick.sub',
  name: 'Sub Kick',
  category: 'drums',
  engine: 'MembraneSynth',
  options: {
    pitchDecay: 0.08,
    octaves: 3,
    envelope: {
      attack: 0.005,
      decay: 1.2,
      sustain: 0,
      release: 0.15,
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
    { macro: 'decay', path: 'options.envelope.decay', min: 0.6, max: 2.0 },
    { macro: 'timbre', path: 'options.octaves', min: 2, max: 5 },
    { macro: 'tension', path: 'options.pitchDecay', min: 0.04, max: 0.12 },
  ],
  tags: ['kick', 'drums', 'sub', 'deep', 'low-end'],
  description:
    'Deep subwoofer kick with a long, pure low-end body and gentle pitch sweep.',
}
