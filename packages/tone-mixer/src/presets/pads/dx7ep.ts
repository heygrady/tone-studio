import type { InstrumentPreset } from '../types.js'

/**
 * FM-inspired bell/electric piano pad approximating DX7 character.
 *
 * Engine: PolySynth — polyphonic with 4-voice cap. Uses sine oscillator with
 * percussive envelope to approximate FM character through subtractive synthesis.
 * True polyphonic FM would require PolySynth(FMSynth) wrapping.
 * Role: Motion/atmosphere layer. Space effects via sends, no chain inserts.
 */
export const padDx7ep: InstrumentPreset = {
  id: 'pads.dx7ep.bell',
  name: 'DX7EP Pad',
  category: 'pads',
  engine: 'PolySynth',
  options: {
    oscillator: {
      type: 'sine',
    },
    filter: {
      type: 'lowpass',
      frequency: 4000,
      Q: 1,
      rolloff: -12,
    },
    envelope: {
      attack: 0.005,
      decay: 0.4,
      sustain: 0.3,
      release: 0.8,
    },
    filterEnvelope: {
      attack: 0.01,
      decay: 0.3,
      sustain: 0.4,
      release: 0.6,
      baseFrequency: 800,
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
      reverb: 0.35,
      delay: 0.15,
    },
  },
  macros: [
    {
      macro: 'timbre',
      path: 'options.filter.frequency',
      min: 500,
      max: 6000,
      taper: 'exponential',
    },
    {
      macro: 'decay',
      path: 'options.envelope.decay',
      min: 0.1,
      max: 0.8,
      taper: 'linear',
    },
    {
      macro: 'expression',
      path: 'options.envelope.release',
      min: 0.2,
      max: 1.5,
      taper: 'linear',
    },
  ],
  tags: ['fm', 'bell', 'epiano', 'dx7', 'percussive'],
  description:
    'FM-inspired bell/electric piano pad approximating DX7 character through subtractive synthesis with reverb and delay sends.',
}
