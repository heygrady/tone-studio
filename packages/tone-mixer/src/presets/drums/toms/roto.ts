import type { InstrumentPreset } from '../../types.js'

/**
 * Roto tom — resonant character with longer pitch sweep for
 * a distinctive rotating-drum feel. Panned slightly right as a mid-low tom.
 */
export const tomRoto: InstrumentPreset = {
  id: 'drums.tom.roto',
  name: 'Roto Tom',
  category: 'drums',
  engine: 'MembraneSynth',
  options: {
    pitchDecay: 0.1,
    octaves: 3.5,
    envelope: {
      attack: 0.001,
      decay: 0.4,
      sustain: 0,
      release: 0.08,
    },
  },
  voiceArchitecture: {
    mode: 'monophonic',
  },
  mix: {
    volume: -6,
    pan: 0.25,
    defaultSends: {
      reverb: 0.25,
    },
  },
  macros: [
    { macro: 'decay', path: 'options.envelope.decay', min: 0.2, max: 0.6 },
    { macro: 'timbre', path: 'options.octaves', min: 2, max: 5 },
    { macro: 'tension', path: 'options.pitchDecay', min: 0.05, max: 0.15 },
  ],
  tags: ['tom', 'drums', 'roto', 'resonant', 'mid-low', 'fill'],
  description:
    'Resonant roto tom with extended pitch sweep for a distinctive rotating-drum feel. Panned slightly right for stereo fill movement.',
}
