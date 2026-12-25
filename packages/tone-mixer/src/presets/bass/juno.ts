import type { InstrumentPreset } from '../types.js'

/**
 * Warm Juno-style PWM bass with gentle portamento.
 *
 * Engine: MonoSynth — monophonic with portamento for musical glide.
 * Role: Warm harmonic bass, sidechain target for kick ducking.
 */
export const bassJuno: InstrumentPreset = {
  id: 'bass.juno.warm',
  name: 'Juno Bass',
  category: 'bass',
  engine: 'MonoSynth',
  options: {
    oscillator: {
      type: 'pulse',
      width: 0.3,
    },
    filter: {
      type: 'lowpass',
      frequency: 1200,
      rolloff: -12,
      Q: 2,
    },
    envelope: {
      attack: 0.01,
      decay: 0.3,
      sustain: 0.6,
      release: 0.15,
    },
    filterEnvelope: {
      attack: 0.01,
      decay: 0.25,
      sustain: 0.4,
      release: 0.15,
      baseFrequency: 200,
      octaves: 2,
    },
  },
  voiceArchitecture: {
    mode: 'monophonic',
    portamento: 0.05,
  },
  mix: {
    volume: -6,
    defaultSends: {
      chorus: 0.15,
    },
    sidechain: {
      isTarget: true,
    },
  },
  macros: [
    {
      macro: 'timbre',
      path: 'options.filter.frequency',
      min: 400,
      max: 3000,
      taper: 'exponential',
    },
    { macro: 'color', path: 'options.oscillator.width', min: 0.1, max: 0.5 },
  ],
  tags: ['bass', 'juno', 'pwm', 'warm', 'analog'],
  description:
    'Warm Juno-style bass with pulse-width modulation character and gentle portamento glide.',
}
