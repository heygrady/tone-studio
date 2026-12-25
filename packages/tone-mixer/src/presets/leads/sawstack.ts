import type { InstrumentPreset } from '../types.js'

/**
 * Fat layered supersaw lead with detuned multi-voice character.
 *
 * Engine: MonoSynth — monophonic with subtle portamento for lead phrasing.
 * Role: Feature lead voice. Uses fatsawtooth with count/spread for supersaw layering.
 */
export const leadSawstack: InstrumentPreset = {
  id: 'leads.sawstack.fat',
  name: 'SawStack Lead',
  category: 'leads',
  engine: 'MonoSynth',
  options: {
    oscillator: {
      type: 'fatsawtooth',
      count: 3,
      spread: 20,
    },
    filter: {
      type: 'lowpass',
      frequency: 3500,
      rolloff: -12,
      Q: 2.5,
    },
    envelope: {
      attack: 0.01,
      decay: 0.3,
      sustain: 0.6,
      release: 0.4,
    },
    filterEnvelope: {
      attack: 0.01,
      decay: 0.2,
      sustain: 0.4,
      release: 0.3,
      baseFrequency: 600,
      octaves: 2.5,
    },
  },
  voiceArchitecture: {
    mode: 'monophonic',
    portamento: 0.03,
  },
  mix: {
    volume: -4,
    defaultSends: {
      reverb: 0.3,
      chorus: 0.15,
      delay: 0.2,
    },
  },
  macros: [
    {
      macro: 'timbre',
      path: 'options.filter.frequency',
      min: 500,
      max: 7000,
      taper: 'exponential',
    },
    {
      macro: 'tension',
      path: 'options.oscillator.spread',
      min: 5,
      max: 40,
      taper: 'linear',
    },
  ],
  tags: ['lead', 'supersaw', 'fat', 'detuned', 'layered'],
  description:
    'Fat supersaw lead with detuned fatsawtooth layering, subtle portamento glide, and spread/filter macros.',
}
