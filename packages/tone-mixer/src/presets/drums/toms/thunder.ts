import type { InstrumentPreset } from '../../types.js'

/**
 * Thunder tom — aggressive, powerful character with extended decay
 * and wide pitch sweep. Panned right as the lowest-register tom.
 */
export const tomThunder: InstrumentPreset = {
  id: 'drums.tom.thunder',
  name: 'Thunder Tom',
  category: 'drums',
  engine: 'MembraneSynth',
  options: {
    pitchDecay: 0.07,
    octaves: 3,
    envelope: {
      attack: 0.001,
      decay: 0.7,
      // Sustain 0 for percussive envelope; DrumPad.triggerAttackRelease
      // discards duration so non-zero sustain would hold indefinitely.
      sustain: 0,
      release: 0.15,
    },
  },
  voiceArchitecture: {
    mode: 'monophonic',
  },
  mix: {
    volume: -6,
    pan: 0.5,
    defaultSends: {
      reverb: 0.3,
    },
  },
  macros: [
    { macro: 'decay', path: 'options.envelope.decay', min: 0.4, max: 1.0 },
    { macro: 'timbre', path: 'options.octaves', min: 2, max: 5 },
    { macro: 'tension', path: 'options.pitchDecay', min: 0.03, max: 0.12 },
  ],
  tags: ['tom', 'drums', 'thunder', 'aggressive', 'powerful', 'low', 'fill'],
  description:
    'Aggressive thunder tom with extended decay and powerful low-end presence. Panned right; generous reverb send adds cinematic depth to fills.',
}
