import type { InstrumentPreset } from '../types.js'

/**
 * Formant-like pad with sawtooth and narrow filter band.
 *
 * Engine: PolySynth — polyphonic with 4-voice cap for atmosphere.
 * Role: Atmospheric vocal texture. Space effects via sends, no chain inserts.
 */
export const padVocal: InstrumentPreset = {
  id: 'pads.vocal.formant',
  name: 'Vocal Pad',
  category: 'pads',
  engine: 'PolySynth',
  options: {
    oscillator: {
      type: 'sawtooth',
    },
    filter: {
      type: 'lowpass',
      frequency: 1500,
      Q: 4.5,
      rolloff: -12,
    },
    envelope: {
      attack: 0.4,
      decay: 0.4,
      sustain: 0.6,
      release: 1.5,
    },
    filterEnvelope: {
      attack: 0.4,
      decay: 0.4,
      sustain: 0.4,
      release: 1.2,
      baseFrequency: 300,
      octaves: 2,
    },
  },
  voiceArchitecture: {
    mode: 'polyphonic',
    maxVoices: 4,
  },
  mix: {
    volume: -10,
    defaultSends: {
      reverb: 0.4,
      chorus: 0.2,
    },
  },
  macros: [
    {
      macro: 'timbre',
      path: 'options.filter.frequency',
      min: 300,
      max: 3000,
      taper: 'exponential',
    },
    {
      macro: 'expression',
      path: 'options.envelope.attack',
      min: 0.1,
      max: 0.8,
      taper: 'linear',
    },
  ],
  tags: ['vocal', 'formant', 'choir', 'atmospheric'],
  description:
    'Formant-like pad with sawtooth oscillator and narrow filter band emulating vocal texture.',
}
