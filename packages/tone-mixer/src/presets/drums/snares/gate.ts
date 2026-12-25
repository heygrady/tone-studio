import type { InstrumentPreset } from '../../types.js'

/**
 * Gated snare — hard-cut envelope designed for classic gated reverb treatment.
 *
 * The preset itself is dry; the gated-space character comes from pairing
 * this with the reverb send bus and applying a gate or short decay on
 * the return. Higher default reverb send supports this routing pattern.
 */
export const snareGate: InstrumentPreset = {
  id: 'drums.snare.gate',
  name: 'Gate Snare',
  category: 'drums',
  engine: 'NoiseSynth',
  options: {
    noise: {
      type: 'white',
    },
    envelope: {
      attack: 0.001,
      decay: 0.15,
      sustain: 0,
      release: 0.01,
    },
  },
  voiceArchitecture: {
    mode: 'monophonic',
  },
  mix: {
    volume: -6,
    defaultSends: {
      reverb: 0.35,
    },
  },
  macros: [
    { macro: 'decay', path: 'options.envelope.decay', min: 0.08, max: 0.3 },
    {
      macro: 'tension',
      path: 'options.envelope.release',
      min: 0.005,
      max: 0.03,
    },
  ],
  tags: ['snare', 'drums', 'gate', 'gated', 'gated-space', 'eighties'],
  description:
    'Hard-gated snare with abrupt cutoff, designed for classic gated reverb treatment via the send bus. The high reverb send default enables the iconic 1980s spatial envelope.',
}
