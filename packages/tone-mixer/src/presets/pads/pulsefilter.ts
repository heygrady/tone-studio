import type { InstrumentPreset } from '../types.js'

/**
 * Pulse oscillator pad with emphasis on filter sweep and PWM character.
 *
 * Engine: PolySynth — polyphonic with 4-voice cap for motion layers.
 * Role: Motion texture layer. Combines PWM character with resonant filter
 * sweep potential. Space effects via sends, no chain inserts.
 */
export const padPulsefilter: InstrumentPreset = {
  id: 'pads.pulsefilter.sweep',
  name: 'PulseFilter Pad',
  category: 'pads',
  engine: 'PolySynth',
  options: {
    oscillator: {
      type: 'pulse',
      width: 0.3,
    },
    filter: {
      type: 'lowpass',
      frequency: 1500,
      Q: 3,
      rolloff: -12,
    },
    envelope: {
      attack: 0.2,
      decay: 0.4,
      sustain: 0.5,
      release: 1.2,
    },
    filterEnvelope: {
      attack: 0.3,
      decay: 0.3,
      sustain: 0.4,
      release: 1.0,
      baseFrequency: 200,
      octaves: 2.5,
    },
  },
  voiceArchitecture: {
    mode: 'polyphonic',
    maxVoices: 4,
  },
  mix: {
    volume: -10,
    defaultSends: {
      reverb: 0.3,
      chorus: 0.2,
    },
  },
  macros: [
    {
      macro: 'timbre',
      path: 'options.filter.frequency',
      min: 200,
      max: 4000,
      taper: 'exponential',
    },
    {
      macro: 'color',
      path: 'options.oscillator.width',
      min: 0.1,
      max: 0.5,
      taper: 'linear',
    },
  ],
  tags: ['pulse', 'filter', 'sweep', 'motion'],
  description:
    'Pulse oscillator pad with resonant filter sweep character and reverb/chorus sends.',
}
