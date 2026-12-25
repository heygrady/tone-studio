import type { InstrumentPreset } from '../types.js'

/**
 * Edgy sync-style bass with aggressive harmonic emphasis and distortion.
 *
 * Engine: MonoSynth — monophonic, no portamento (percussive and precise).
 * Role: Hard-edged bass, sidechain target for kick ducking.
 *
 * Oscillator sync character is approximated via high-resonance filter
 * and distortion chain insert, producing the biting harmonic emphasis
 * characteristic of sync bass patches.
 */
export const bassSync: InstrumentPreset = {
  id: 'bass.sync.edge',
  name: 'Sync Bass',
  category: 'bass',
  engine: 'MonoSynth',
  options: {
    oscillator: {
      type: 'sawtooth',
    },
    filter: {
      type: 'lowpass',
      frequency: 1400,
      rolloff: -24,
      Q: 6,
    },
    envelope: {
      attack: 0.003,
      decay: 0.25,
      sustain: 0.5,
      release: 0.1,
    },
    filterEnvelope: {
      attack: 0.005,
      decay: 0.2,
      sustain: 0.3,
      release: 0.1,
      baseFrequency: 200,
      octaves: 3,
    },
  },
  voiceArchitecture: {
    mode: 'monophonic',
  },
  mix: {
    volume: -6,
    sidechain: {
      isTarget: true,
    },
  },
  chain: [{ type: 'distortion', options: { distortion: 0.25 } }],
  macros: [
    {
      macro: 'timbre',
      path: 'options.filter.frequency',
      min: 300,
      max: 3000,
      taper: 'exponential',
    },
    {
      macro: 'tension',
      path: 'chain.0.options.distortion',
      min: 0.05,
      max: 0.6,
      taper: 'linear',
    },
  ],
  tags: ['bass', 'digital', 'sync', 'edgy'],
  description:
    'Edgy sync-style bass with sawtooth oscillator, high-resonance filter, and distortion for biting harmonic character.',
}
