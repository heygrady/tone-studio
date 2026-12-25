import type { InstrumentPreset } from '../../types.js'

/**
 * Rack tom — mid-range punchy character with moderate pitch sweep.
 * Centered in the stereo field as the mid-register tom.
 */
export const tomRack: InstrumentPreset = {
  id: 'drums.tom.rack',
  name: 'Rack Tom',
  category: 'drums',
  engine: 'MembraneSynth',
  options: {
    pitchDecay: 0.06,
    octaves: 3,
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
    pan: 0,
    defaultSends: {
      reverb: 0.2,
    },
  },
  macros: [
    { macro: 'decay', path: 'options.envelope.decay', min: 0.15, max: 0.5 },
    { macro: 'timbre', path: 'options.octaves', min: 2, max: 5 },
    { macro: 'tension', path: 'options.pitchDecay', min: 0.03, max: 0.1 },
  ],
  tags: ['tom', 'drums', 'rack', 'mid', 'punchy', 'fill'],
  description:
    'Mid-range rack tom with punchy attack and moderate pitch sweep. Centered in the stereo field for balanced fill placement.',
}
