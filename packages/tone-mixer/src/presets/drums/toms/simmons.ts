import type { InstrumentPreset } from '../../types.js'

/**
 * Simmons-style electronic tom — classic pitch sweep with synthetic character.
 * Panned slightly left as a high-register tom for stereo fill movement.
 */
export const tomSimmons: InstrumentPreset = {
  id: 'drums.tom.simmons',
  name: 'Simmons Tom',
  category: 'drums',
  engine: 'MembraneSynth',
  options: {
    pitchDecay: 0.08,
    octaves: 4,
    envelope: {
      attack: 0.001,
      decay: 0.35,
      sustain: 0,
      release: 0.06,
    },
  },
  voiceArchitecture: {
    mode: 'monophonic',
  },
  mix: {
    volume: -6,
    pan: -0.4,
    defaultSends: {
      reverb: 0.2,
    },
  },
  macros: [
    { macro: 'decay', path: 'options.envelope.decay', min: 0.15, max: 0.6 },
    { macro: 'timbre', path: 'options.octaves', min: 2, max: 6 },
    { macro: 'tension', path: 'options.pitchDecay', min: 0.04, max: 0.15 },
  ],
  tags: ['tom', 'drums', 'simmons', 'electronic', 'high', 'fill'],
  description:
    'Classic Simmons electronic tom with dramatic pitch sweep. High-register placement; panned left for stereo fill movement across the drum kit.',
}
