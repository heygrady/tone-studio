import type { InstrumentPreset } from '../types.js'

/**
 * Clean sine sub-bass. Deep fundamental with minimal harmonics.
 *
 * Engine: MonoSynth — monophonic, no portamento (clean sub doesn't glide).
 * Role: Low-end foundation, sidechain target for kick ducking.
 */
export const bassSub: InstrumentPreset = {
  id: 'bass.sub.clean',
  name: 'Sub Bass',
  category: 'bass',
  engine: 'MonoSynth',
  options: {
    oscillator: {
      type: 'sine',
    },
    filter: {
      type: 'lowpass',
      frequency: 300,
      rolloff: -24,
    },
    envelope: {
      attack: 0.005,
      decay: 0.3,
      sustain: 0.8,
      release: 0.1,
    },
    filterEnvelope: {
      attack: 0.005,
      decay: 0.2,
      sustain: 0.5,
      release: 0.1,
      baseFrequency: 100,
      octaves: 1,
    },
  },
  voiceArchitecture: {
    mode: 'monophonic',
  },
  mix: {
    volume: -8,
    sidechain: {
      isTarget: true,
    },
  },
  macros: [
    {
      macro: 'decay',
      path: 'options.envelope.decay',
      min: 0.1,
      max: 0.8,
      taper: 'logarithmic',
    },
    {
      macro: 'timbre',
      path: 'options.filter.frequency',
      min: 100,
      max: 600,
      taper: 'exponential',
    },
  ],
  tags: ['bass', 'sub', 'sine', 'clean', 'foundation'],
  description:
    'Deep sine sub-bass for low-end foundation. No portamento — clean and solid.',
}
