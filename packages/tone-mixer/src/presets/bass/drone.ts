import type { InstrumentPreset } from '../types.js'

/**
 * Sustained drone bass for ambient low-end. Minimal filter movement, long sustain.
 *
 * Engine: MonoSynth — monophonic with slow portamento for ambient transitions.
 * Role: Ambient low-end foundation, sidechain target for kick ducking.
 */
export const bassDrone: InstrumentPreset = {
  id: 'bass.drone.sustain',
  name: 'Drone Bass',
  category: 'bass',
  engine: 'MonoSynth',
  options: {
    oscillator: {
      type: 'sawtooth',
    },
    filter: {
      type: 'lowpass',
      frequency: 500,
      rolloff: -12,
      Q: 1,
    },
    envelope: {
      attack: 0.2,
      decay: 0.1,
      sustain: 1.0,
      release: 0.8,
    },
    filterEnvelope: {
      attack: 0.3,
      decay: 0.2,
      sustain: 0.8,
      release: 0.5,
      baseFrequency: 100,
      octaves: 1.5,
    },
  },
  voiceArchitecture: {
    mode: 'monophonic',
    portamento: 0.15,
  },
  mix: {
    volume: -8,
    defaultSends: {
      reverb: 0.25,
    },
    sidechain: {
      isTarget: true,
    },
  },
  macros: [
    {
      macro: 'timbre',
      path: 'options.filter.frequency',
      min: 100,
      max: 1200,
      taper: 'exponential',
    },
    { macro: 'space', path: 'mix.defaultSends.reverb', min: 0, max: 0.5 },
  ],
  tags: ['bass', 'analog', 'drone', 'ambient'],
  description:
    'Sustained drone bass with slow attack, gentle filtering, and ambient reverb. Slow portamento for smooth transitions.',
}
