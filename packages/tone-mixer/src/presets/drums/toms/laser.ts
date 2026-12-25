import type { InstrumentPreset } from '../../types.js'

/**
 * Laser tom — extreme pitch sweep for zappy electronic character.
 * Panned moderately left as a high-register tom.
 */
export const tomLaser: InstrumentPreset = {
  id: 'drums.tom.laser',
  name: 'Laser Tom',
  category: 'drums',
  engine: 'MembraneSynth',
  options: {
    pitchDecay: 0.12,
    octaves: 7,
    envelope: {
      attack: 0.001,
      decay: 0.3,
      sustain: 0,
      release: 0.04,
    },
  },
  voiceArchitecture: {
    mode: 'monophonic',
  },
  mix: {
    volume: -6,
    pan: -0.25,
    defaultSends: {
      reverb: 0.15,
    },
  },
  macros: [
    { macro: 'decay', path: 'options.envelope.decay', min: 0.15, max: 0.5 },
    { macro: 'timbre', path: 'options.octaves', min: 5, max: 8 },
    { macro: 'tension', path: 'options.pitchDecay', min: 0.06, max: 0.2 },
  ],
  tags: ['tom', 'drums', 'laser', 'zappy', 'electronic', 'high', 'fill'],
  description:
    'Extreme pitch sweep tom producing a zappy laser-like character. High-register placement; panned slightly left for stereo fill interest.',
}
