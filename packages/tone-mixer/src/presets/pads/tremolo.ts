import type { InstrumentPreset } from '../types.js'

/**
 * Tremolo-ready pad with triangle oscillator for runtime modulation.
 *
 * Engine: PolySynth — polyphonic with 4-voice cap for motion layers.
 * Role: Motion texture layer. Runtime tremolo LFO modulates volume for
 * rhythmic pulsing effect. Space effects via sends, no chain inserts.
 */
export const padTremolo: InstrumentPreset = {
  id: 'pads.tremolo.pulse',
  name: 'Tremolo Pad',
  category: 'pads',
  engine: 'PolySynth',
  options: {
    oscillator: {
      type: 'triangle',
    },
    filter: {
      type: 'lowpass',
      frequency: 2000,
      Q: 1,
      rolloff: -12,
    },
    envelope: {
      attack: 0.2,
      decay: 0.4,
      sustain: 0.6,
      release: 1.2,
    },
    filterEnvelope: {
      attack: 0.2,
      decay: 0.3,
      sustain: 0.5,
      release: 1.0,
      baseFrequency: 300,
      octaves: 2,
    },
  },
  voiceArchitecture: {
    mode: 'polyphonic',
    maxVoices: 4,
  },
  mix: {
    volume: -8,
    defaultSends: {
      reverb: 0.3,
      chorus: 0.15,
    },
  },
  macros: [
    {
      macro: 'timbre',
      path: 'options.filter.frequency',
      min: 300,
      max: 4000,
      taper: 'exponential',
    },
    {
      macro: 'expression',
      path: 'options.envelope.attack',
      min: 0.05,
      max: 0.5,
      taper: 'linear',
    },
  ],
  tags: ['tremolo', 'rhythmic', 'motion', 'pulse'],
  description:
    'Tremolo-ready pad with triangle oscillator. Runtime tremolo LFO modulates volume for rhythmic pulsing.',
}
