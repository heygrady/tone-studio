import type { InstrumentPreset } from '../types.js'

/**
 * Slappy articulated bass with fast attack and release.
 *
 * Engine: MonoSynth — monophonic, no portamento (percussive and precise).
 * Role: Articulated bass with pop/slap character, sidechain target for kick ducking.
 *
 * Emulates the pop/slap playing technique with a very fast envelope
 * and a bright filter envelope for the initial "pop" before settling
 * into a short, clean body.
 */
export const bassSlap: InstrumentPreset = {
  id: 'bass.slap.pop',
  name: 'Slap Bass',
  category: 'bass',
  engine: 'MonoSynth',
  options: {
    oscillator: {
      type: 'triangle',
    },
    filter: {
      type: 'lowpass',
      frequency: 1400,
      rolloff: -12,
      Q: 3,
    },
    envelope: {
      attack: 0.001,
      decay: 0.1,
      sustain: 0.15,
      release: 0.05,
    },
    filterEnvelope: {
      attack: 0.001,
      decay: 0.06,
      sustain: 0.15,
      release: 0.05,
      baseFrequency: 200,
      octaves: 3,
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
      macro: 'expression',
      path: 'options.envelope.release',
      min: 0.02,
      max: 0.2,
      taper: 'linear',
    },
    {
      macro: 'timbre',
      path: 'options.filter.frequency',
      min: 400,
      max: 3000,
      taper: 'exponential',
    },
  ],
  tags: ['bass', 'digital', 'slap', 'articulated'],
  description:
    'Slappy articulated bass with triangle oscillator, fast attack/release, and bright filter pop for slap character.',
}
