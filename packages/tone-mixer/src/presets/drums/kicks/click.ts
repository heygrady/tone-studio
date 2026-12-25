import type { InstrumentPreset } from '../../types.js'

/**
 * Punchy click kick with sharp transient attack and short body.
 */
export const kickClick: InstrumentPreset = {
  id: 'drums.kick.click',
  name: 'Click Kick',
  category: 'drums',
  engine: 'MembraneSynth',
  options: {
    pitchDecay: 0.02,
    octaves: 5,
    envelope: {
      attack: 0.001,
      decay: 0.15,
      sustain: 0,
      release: 0.03,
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
    { macro: 'decay', path: 'options.envelope.decay', min: 0.05, max: 0.3 },
    { macro: 'timbre', path: 'options.octaves', min: 3, max: 7 },
    { macro: 'tension', path: 'options.pitchDecay', min: 0.01, max: 0.04 },
  ],
  tags: ['kick', 'drums', 'click', 'punchy', 'short'],
  description:
    'Tight click kick with sharp transient and minimal sustain for punchy mixes.',
}
