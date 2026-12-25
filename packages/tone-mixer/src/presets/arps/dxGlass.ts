import type { InstrumentPreset } from '../types.js'

/**
 * Bright DX-style glass arp for classic 80s digital sparkle.
 */
export const arpDxGlass: InstrumentPreset = {
  id: 'arps.dx.glass',
  name: 'Arp DX Glass',
  category: 'arps',
  engine: 'FMSynth',
  options: {
    harmonicity: 2.2,
    modulationIndex: 8,
    oscillator: {
      type: 'sine',
    },
    modulation: {
      type: 'triangle',
    },
    envelope: {
      attack: 0.002,
      decay: 0.26,
      sustain: 0.12,
      release: 0.14,
    },
    modulationEnvelope: {
      attack: 0.001,
      decay: 0.14,
      sustain: 0.08,
      release: 0.1,
    },
  },
  voiceArchitecture: {
    mode: 'monophonic',
    portamento: 0.008,
  },
  mix: {
    volume: -3,
    defaultSends: {
      delay: 0.1,
      reverb: 0.08,
    },
  },
  macros: [
    { macro: 'timbre', path: 'options.modulationIndex', min: 4, max: 20 },
    { macro: 'color', path: 'options.harmonicity', min: 1.4, max: 5.2 },
  ],
  tags: ['arp', 'dx', 'fm', 'glass', 'digital'],
  description:
    'DX-inspired glassy arp with bright upper harmonics and short digital tail.',
}
