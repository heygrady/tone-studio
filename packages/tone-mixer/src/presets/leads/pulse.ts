import type { InstrumentPreset } from '../types.js'

/**
 * PWM-style pulse lead with width modulation character.
 *
 * Engine: MonoSynth — monophonic with subtle portamento for analog feel.
 * Role: Melodic lead voice. Pulse width macro for timbral expression.
 */
export const leadPulse: InstrumentPreset = {
  id: 'leads.pulse.pwm',
  name: 'Pulse Lead',
  category: 'leads',
  engine: 'MonoSynth',
  options: {
    oscillator: {
      type: 'pulse',
      width: 0.3,
    },
    filter: {
      type: 'lowpass',
      frequency: 3000,
      rolloff: -12,
      Q: 3,
    },
    envelope: {
      attack: 0.01,
      decay: 0.2,
      sustain: 0.55,
      release: 0.35,
    },
    filterEnvelope: {
      attack: 0.01,
      decay: 0.15,
      sustain: 0.4,
      release: 0.25,
      baseFrequency: 600,
      octaves: 2,
    },
  },
  voiceArchitecture: {
    mode: 'monophonic',
    portamento: 0.04,
  },
  mix: {
    volume: -4,
    defaultSends: {
      reverb: 0.25,
      chorus: 0.2,
    },
  },
  macros: [
    {
      macro: 'timbre',
      path: 'options.filter.frequency',
      min: 400,
      max: 6000,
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
  tags: ['lead', 'pulse', 'pwm', 'warm', 'analog'],
  description:
    'PWM pulse lead with asymmetric width for warm analog character and timbral expression via macros.',
}
