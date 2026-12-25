import type { InstrumentPreset } from '../types.js'

/**
 * Bright FM pluck lead inspired by the Axel F theme.
 *
 * Engine: FMSynth — monophonic, no portamento for percussive pluck precision.
 * Role: Melodic lead voice. Integer harmonicity for musical FM spectrum.
 */
export const leadAxel: InstrumentPreset = {
  id: 'leads.axel.pluck',
  name: 'Axel Lead',
  category: 'leads',
  engine: 'FMSynth',
  options: {
    harmonicity: 2,
    modulationIndex: 5,
    oscillator: {
      type: 'sine',
    },
    modulation: {
      type: 'square',
    },
    envelope: {
      attack: 0.003,
      decay: 0.2,
      sustain: 0.15,
      release: 0.3,
    },
    modulationEnvelope: {
      attack: 0.003,
      decay: 0.15,
      sustain: 0.1,
      release: 0.2,
    },
  },
  voiceArchitecture: {
    mode: 'monophonic',
  },
  mix: {
    volume: -4,
    defaultSends: {
      reverb: 0.25,
      delay: 0.2,
    },
  },
  macros: [
    {
      macro: 'timbre',
      path: 'options.modulationIndex',
      min: 1,
      max: 12,
      taper: 'exponential',
    },
    {
      macro: 'decay',
      path: 'options.envelope.decay',
      min: 0.05,
      max: 0.5,
      taper: 'linear',
    },
  ],
  tags: ['lead', 'fm', 'pluck', 'bright', 'percussive'],
  description:
    'Bright FM pluck lead with percussive attack and bell-like harmonics, inspired by the Axel F theme.',
}
