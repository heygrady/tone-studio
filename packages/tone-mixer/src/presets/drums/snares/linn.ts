import type { InstrumentPreset } from '../../types.js'

/**
 * Classic Linn-style digital snare — white noise burst with tight decay.
 */
export const snareLinn: InstrumentPreset = {
  id: 'drums.snare.linn',
  name: 'Linn Snare',
  category: 'drums',
  engine: 'NoiseSynth',
  options: {
    noise: {
      type: 'white',
    },
    envelope: {
      attack: 0.001,
      decay: 0.2,
      sustain: 0,
      release: 0.05,
    },
  },
  voiceArchitecture: {
    mode: 'monophonic',
  },
  mix: {
    volume: -6,
    defaultSends: {
      reverb: 0.2,
    },
  },
  macros: [
    { macro: 'decay', path: 'options.envelope.decay', min: 0.1, max: 0.4 },
    { macro: 'tension', path: 'options.envelope.release', min: 0.02, max: 0.1 },
  ],
  tags: ['snare', 'drums', 'digital', 'linn', 'gated-space'],
  description:
    'Classic digital snare with tight punch and controlled decay, inspired by the LinnDrum. Suits gated reverb treatment on the send bus.',
}
