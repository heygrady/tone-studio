import type { InstrumentPreset } from '../types.js'

/**
 * Guitar-like saw lead with warm glide and expressive filter control.
 *
 * Engine: MonoSynth — monophonic with subtle portamento for guitar-like slides.
 * Role: Melodic lead voice. Space effects via sends, distortion-free chain.
 */
export const leadCrockett: InstrumentPreset = {
  id: 'leads.crockett.guitar',
  name: 'Crockett Lead',
  category: 'leads',
  engine: 'MonoSynth',
  options: {
    oscillator: {
      type: 'sawtooth',
    },
    filter: {
      type: 'lowpass',
      frequency: 3000,
      rolloff: -12,
      Q: 2,
    },
    envelope: {
      attack: 0.05,
      decay: 0.3,
      sustain: 0.6,
      release: 0.4,
    },
    filterEnvelope: {
      attack: 0.05,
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
      delay: 0.25,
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
    { macro: 'tension', path: 'options.filter.Q', min: 1, max: 12 },
  ],
  tags: ['lead', 'saw', 'guitar', 'warm', 'glide'],
  description:
    'Guitar-like sawtooth lead with subtle portamento glide and expressive filter macros.',
}
