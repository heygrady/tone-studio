import type { InstrumentPreset } from '../types.js'

/**
 * 303-style acid bass with resonant squelch and portamento glide.
 *
 * Engine: MonoSynth — monophonic with portamento for signature 303 glide.
 * Role: Driving acid line, sidechain target for kick ducking.
 */
export const bassAcid: InstrumentPreset = {
  id: 'bass.acid.squelch',
  name: 'Acid Bass',
  category: 'bass',
  engine: 'MonoSynth',
  options: {
    oscillator: {
      type: 'sawtooth',
    },
    filter: {
      type: 'lowpass',
      frequency: 800,
      rolloff: -24,
      Q: 8,
    },
    envelope: {
      attack: 0.005,
      decay: 0.2,
      sustain: 0.3,
      release: 0.05,
    },
    filterEnvelope: {
      attack: 0.01,
      decay: 0.15,
      sustain: 0.2,
      release: 0.05,
      baseFrequency: 200,
      octaves: 3,
    },
  },
  voiceArchitecture: {
    mode: 'monophonic',
    portamento: 0.08,
  },
  mix: {
    volume: -6,
    defaultSends: {
      delay: 0.1,
    },
    sidechain: {
      isTarget: true,
    },
  },
  chain: [{ type: 'distortion', options: { distortion: 0.2 } }],
  macros: [
    {
      macro: 'timbre',
      path: 'options.filter.frequency',
      min: 200,
      max: 4000,
      taper: 'exponential',
    },
    { macro: 'tension', path: 'options.filter.Q', min: 1, max: 15 },
  ],
  tags: ['bass', 'acid', '303', 'squelch', 'resonant'],
  description:
    'Classic 303-style acid bass with sawtooth oscillator, resonant filter, and portamento glide.',
}
