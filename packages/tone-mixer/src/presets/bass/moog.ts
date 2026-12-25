import type { InstrumentPreset } from '../types.js'

/**
 * Fat Moog-style bass with warm sawtooth and resonant low-pass filter.
 *
 * Engine: MonoSynth — monophonic with portamento for characteristic Moog glide.
 * Role: Rich harmonic bass, sidechain target for kick ducking.
 */
export const bassMoog: InstrumentPreset = {
  id: 'bass.moog.fat',
  name: 'Fat Moog',
  category: 'bass',
  engine: 'MonoSynth',
  options: {
    oscillator: {
      type: 'sawtooth',
    },
    filter: {
      type: 'lowpass',
      frequency: 1000,
      rolloff: -24,
      Q: 2.5,
    },
    envelope: {
      attack: 0.015,
      decay: 0.4,
      sustain: 0.75,
      release: 0.15,
    },
    filterEnvelope: {
      attack: 0.01,
      decay: 0.3,
      sustain: 0.4,
      release: 0.15,
      baseFrequency: 150,
      octaves: 2.5,
    },
  },
  voiceArchitecture: {
    mode: 'monophonic',
    portamento: 0.08,
  },
  mix: {
    volume: -6,
    sidechain: {
      isTarget: true,
    },
  },
  macros: [
    {
      macro: 'timbre',
      path: 'options.filter.frequency',
      min: 200,
      max: 3000,
      taper: 'exponential',
    },
    {
      macro: 'decay',
      path: 'options.envelope.decay',
      min: 0.1,
      max: 1.0,
      taper: 'linear',
    },
  ],
  tags: ['bass', 'analog', 'moog', 'warm'],
  description:
    'Warm Moog-style bass with sawtooth oscillator, resonant low-pass filter, and portamento glide.',
}
