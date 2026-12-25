import type { InstrumentPreset } from '../types.js'

/**
 * Reese bass with multi-voice phase beating via fatsawtooth oscillator.
 *
 * Engine: MonoSynth — monophonic, no portamento (Reese bass is typically static).
 * Role: Phase-beating low-end, sidechain target for kick ducking.
 *
 * Uses `fatsawtooth` with `count` and `spread` for proper multi-voice detuning.
 * A single `sawtooth` with `detune` does not create the Reese effect — it
 * requires phase cancellation between multiple internal oscillator voices.
 */
export const bassReese: InstrumentPreset = {
  id: 'bass.reese.detune',
  name: 'Reese Bass',
  category: 'bass',
  engine: 'MonoSynth',
  options: {
    oscillator: {
      type: 'fatsawtooth',
      count: 3,
      spread: 15,
    },
    filter: {
      type: 'lowpass',
      frequency: 1000,
      rolloff: -24,
      Q: 1.5,
    },
    envelope: {
      attack: 0.005,
      decay: 0.3,
      sustain: 0.55,
      release: 0.12,
    },
    filterEnvelope: {
      attack: 0.01,
      decay: 0.2,
      sustain: 0.4,
      release: 0.1,
      baseFrequency: 150,
      octaves: 2,
    },
  },
  voiceArchitecture: {
    mode: 'monophonic',
  },
  mix: {
    volume: -6,
    defaultSends: {
      chorus: 0.1,
    },
    sidechain: {
      isTarget: true,
    },
  },
  macros: [
    {
      macro: 'timbre',
      path: 'options.filter.frequency',
      min: 200,
      max: 2500,
      taper: 'exponential',
    },
    {
      macro: 'tension',
      path: 'options.oscillator.spread',
      min: 5,
      max: 30,
      taper: 'linear',
    },
  ],
  tags: ['bass', 'analog', 'reese', 'detuned'],
  description:
    'Classic Reese bass with multi-voice fatsawtooth phase beating and subtle chorus for width.',
}
