import type { InstrumentPreset } from '../../types.js'

/**
 * Floor tom — deep low-register tom with extended decay.
 * Panned right as the low-register anchor of fill movements.
 */
export const tomFloor: InstrumentPreset = {
  id: 'drums.tom.floor',
  name: 'Floor Tom',
  category: 'drums',
  engine: 'MembraneSynth',
  options: {
    pitchDecay: 0.05,
    octaves: 2.5,
    envelope: {
      attack: 0.001,
      decay: 0.5,
      sustain: 0,
      release: 0.1,
    },
  },
  voiceArchitecture: {
    mode: 'monophonic',
  },
  mix: {
    volume: -6,
    pan: 0.4,
    defaultSends: {
      reverb: 0.2,
    },
  },
  macros: [
    { macro: 'decay', path: 'options.envelope.decay', min: 0.25, max: 0.8 },
    { macro: 'timbre', path: 'options.octaves', min: 1.5, max: 4 },
    { macro: 'tension', path: 'options.pitchDecay', min: 0.02, max: 0.08 },
  ],
  tags: ['tom', 'drums', 'floor', 'deep', 'low', 'fill'],
  description:
    'Deep floor tom with extended decay and low-register body. Panned right as the anchor of descending stereo fill movement.',
}
