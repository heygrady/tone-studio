import type { InstrumentPreset } from '../types.js'

/**
 * Punchy click bass with pronounced attack transient.
 *
 * Engine: MonoSynth — monophonic, no portamento (percussive and precise).
 * Role: Punchy transient bass, sidechain target for kick ducking.
 *
 * The "click" comes from the fast filter envelope opening — a high
 * initial frequency that decays quickly to the base, producing a
 * pronounced transient burst before settling into the body.
 */
export const bassClick: InstrumentPreset = {
  id: 'bass.click.punch',
  name: 'Click Bass',
  category: 'bass',
  engine: 'MonoSynth',
  options: {
    oscillator: {
      type: 'square',
    },
    filter: {
      type: 'lowpass',
      frequency: 1000,
      rolloff: -24,
      Q: 3,
    },
    envelope: {
      attack: 0.001,
      decay: 0.15,
      sustain: 0.4,
      release: 0.08,
    },
    filterEnvelope: {
      attack: 0.001,
      decay: 0.08,
      sustain: 0.2,
      release: 0.08,
      baseFrequency: 150,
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
  macros: [
    {
      macro: 'timbre',
      path: 'options.filter.frequency',
      min: 300,
      max: 2500,
      taper: 'exponential',
    },
    {
      macro: 'decay',
      path: 'options.envelope.decay',
      min: 0.05,
      max: 0.4,
      taper: 'linear',
    },
  ],
  tags: ['bass', 'digital', 'click', 'punchy'],
  description:
    'Punchy click bass with square oscillator and fast filter envelope for pronounced attack transient.',
}
