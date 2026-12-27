import type { Rig } from '../session.js'

/**
 * Wide, dramatic cinematic-electronic rig: deep sub-drone and taiko percussion
 * anchoring neo-romantic strings, a resonant modular arpeggiator, and analog
 * brass swells.
 */
export const grid: Rig = {
  parts: {
    drums: {
      profile: 'cinema-drums',
      knobs: { tone: 0.5, decay: 0.55, color: 0.1, space: 1 },
      channel: {
        level: -2.5,
        pan: 0,
        mute: false,
        group: 'rhythm',
        duck: 0,
        sends: { reverb: -14 },
      },
    },
    bass: {
      profile: 'sub-drone',
      knobs: { tone: 0.45, decay: 0.55, color: 0.25, space: 0.1 },
      channel: {
        level: -0.5,
        pan: 0,
        mute: false,
        group: 'rhythm',
        duck: 6,
        sends: { reverb: -28 },
      },
    },
    chords: {
      profile: 'cinema-strings',
      knobs: { tone: 0.5, decay: 0.6, color: 0, space: 0.8 },
      channel: {
        level: -8.5,
        pan: 0,
        mute: false,
        duck: 7,
        sends: { reverb: -6 },
      },
    },
    arp: {
      profile: 'modular-arp',
      knobs: { tone: 0.55, decay: 0.45, color: 0.15, space: 0.65 },
      channel: {
        level: -6.5,
        pan: -0.22,
        mute: false,
        duck: 3,
        sends: { reverb: -10, delay: -9 },
      },
    },
    lead: {
      profile: 'analog-brass',
      knobs: { tone: 0.55, decay: 0.55, color: 0.2, space: 0.5 },
      channel: {
        level: -4,
        pan: 0.1,
        mute: false,
        duck: 2,
        sends: { reverb: -9, delay: -12 },
      },
    },
  },
  groups: { rhythm: { level: 0 } },
  returns: {
    reverb: { level: 0, decay: 3.4 },
    delay: { level: 0, steps: 3, feedback: 0.38, reverb: -10 },
  },
  master: { level: -1.5 },
}
