import type { InstrumentPreset } from '../types.js'

/**
 * Heavy wobble bass with wide filter range for dubstep-style movement.
 *
 * Engine: MonoSynth — monophonic, no portamento (wobble bass is static).
 * Role: Heavy filtered bass, sidechain target for kick ducking.
 *
 * The preset defines the filter range via macros. Runtime LFO modulation
 * of the `timbre` macro creates the wobble effect — that is a later phase
 * concern, not encoded in the preset data.
 */
export const bassWub: InstrumentPreset = {
  id: 'bass.wub.wobble',
  name: 'Wobble Bass',
  category: 'bass',
  engine: 'MonoSynth',
  options: {
    oscillator: {
      type: 'sawtooth',
    },
    filter: {
      type: 'lowpass',
      frequency: 600,
      rolloff: -24,
      Q: 5,
    },
    envelope: {
      attack: 0.005,
      decay: 0.2,
      sustain: 0.8,
      release: 0.15,
    },
    filterEnvelope: {
      attack: 0.01,
      decay: 0.15,
      sustain: 0.6,
      release: 0.15,
      baseFrequency: 100,
      octaves: 2,
    },
  },
  voiceArchitecture: {
    mode: 'monophonic',
  },
  mix: {
    volume: -6,
    sidechain: {
      isTarget: true,
    },
  },
  chain: [{ type: 'distortion', options: { distortion: 0.15 } }],
  macros: [
    {
      macro: 'timbre',
      path: 'options.filter.frequency',
      min: 100,
      max: 3000,
      taper: 'exponential',
    },
    {
      macro: 'color',
      path: 'options.filter.Q',
      min: 1,
      max: 12,
      taper: 'linear',
    },
  ],
  tags: ['bass', 'digital', 'wobble', 'heavy'],
  description:
    'Heavy wobble bass with sawtooth oscillator and wide filter range. Runtime LFO modulation of the timbre macro creates the wobble effect.',
}
