import type { InstrumentPreset } from '../types.js'

/**
 * Chime-focused arp built for dotted-delay rhythmic space.
 */
export const arpChimeDelay: InstrumentPreset = {
  id: 'arps.chime.delay',
  name: 'Arp Chime Delay',
  category: 'arps',
  engine: 'FMSynth',
  options: {
    harmonicity: 1.8,
    modulationIndex: 7,
    oscillator: {
      type: 'sine',
    },
    modulation: {
      type: 'triangle',
    },
    envelope: {
      attack: 0.002,
      decay: 0.24,
      sustain: 0.12,
      release: 0.2,
    },
    modulationEnvelope: {
      attack: 0.001,
      decay: 0.12,
      sustain: 0.08,
      release: 0.1,
    },
  },
  voiceArchitecture: {
    mode: 'monophonic',
    portamento: 0.006,
  },
  mix: {
    volume: -3,
    defaultSends: {
      delay: 0.18,
      reverb: 0.08,
    },
  },
  macros: [
    { macro: 'space', path: 'mix.defaultSends.delay', min: 0.1, max: 0.4 },
    { macro: 'timbre', path: 'options.modulationIndex', min: 4, max: 16 },
  ],
  tags: ['arp', 'chime', 'delay', 'fm', 'sparkle'],
  description:
    'Bright chime arp voiced for delay-driven rhythmic motion and 80s sparkle.',
}
