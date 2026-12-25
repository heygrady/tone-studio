import type { InstrumentPreset } from '../types.js'

/**
 * Percussive pluck bass with triangle wave and fast decay.
 *
 * Engine: MonoSynth — monophonic, no portamento (percussive bass is precise).
 * Role: Clean percussive bass, sidechain target for kick ducking.
 */
export const bassPluck: InstrumentPreset = {
  id: 'bass.pluck.triangle',
  name: 'Pluck Bass',
  category: 'bass',
  engine: 'MonoSynth',
  options: {
    oscillator: {
      type: 'triangle',
    },
    filter: {
      type: 'lowpass',
      frequency: 1200,
      rolloff: -12,
      Q: 2,
    },
    envelope: {
      attack: 0.003,
      decay: 0.15,
      sustain: 0.25,
      release: 0.08,
    },
    filterEnvelope: {
      attack: 0.003,
      decay: 0.1,
      sustain: 0.3,
      release: 0.08,
      baseFrequency: 200,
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
  macros: [
    {
      macro: 'decay',
      path: 'options.envelope.decay',
      min: 0.05,
      max: 0.4,
      taper: 'linear',
    },
    {
      macro: 'timbre',
      path: 'options.filter.frequency',
      min: 300,
      max: 2500,
      taper: 'exponential',
    },
  ],
  tags: ['bass', 'digital', 'pluck', 'percussive'],
  description:
    'Percussive pluck bass with triangle oscillator, fast attack, and quick decay for clean defined transients.',
}
