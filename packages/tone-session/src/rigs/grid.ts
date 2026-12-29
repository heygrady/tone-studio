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
      knobs: { tone: 0.6, decay: 0.55, color: 0.1, space: 1 },
      channel: {
        level: -5.5,
        pan: 0,
        mute: false,
        group: 'rhythm',
        duck: 0,
        crush: 0.28,
        eq: { lowDb: 2, highDb: 1.5 },
        sends: { reverb: -12 },
      },
    },
    bass: {
      profile: 'sub-drone',
      knobs: { tone: 0.5, decay: 0.55, color: 0.25, space: 0.1 },
      channel: {
        level: 0.5,
        pan: 0,
        mute: false,
        group: 'rhythm',
        duck: 6,
        grit: 0.15,
        eq: { lowDb: 1, midDb: -1.5, midHz: 320 },
        sends: {},
      },
    },
    chords: {
      profile: 'cinema-strings',
      knobs: { tone: 0.54, decay: 0.6, color: 0, space: 1 },
      channel: {
        level: -5.5,
        pan: 0,
        mute: false,
        duck: 7,
        eq: { midDb: -2.5, midHz: 300, highDb: 1 },
        inserts: [
          { type: 'highpass', frequency: 240, Q: 0.7 },
          { type: 'lowpass', frequency: 6800, Q: 0.6 },
          {
            type: 'chorus',
            frequency: 0.4,
            delayTime: 3.6,
            depth: 0.4,
            wet: 0.16,
          },
        ],
        sends: { reverb: -7.5, delay: -14 },
      },
    },
    arp: {
      profile: 'modular-arp',
      knobs: { tone: 0.64, decay: 0.45, color: 0.15, space: 0.9 },
      channel: {
        level: -2,
        pan: -0.58,
        mute: false,
        duck: 3,
        eq: { midDb: -1.5, midHz: 350, highDb: 1.5 },
        inserts: [{ type: 'highpass', frequency: 260, Q: 0.7 }],
        sends: { reverb: -11, delay: -7 },
      },
    },
    lead: {
      profile: 'analog-brass',
      knobs: { tone: 0.6, decay: 0.55, color: 0.2, space: 0.78 },
      channel: {
        level: -1,
        pan: 0.28,
        mute: false,
        duck: 2,
        eq: { midDb: 1.5, midHz: 2800, highDb: 1 },
        inserts: [{ type: 'highpass', frequency: 300, Q: 0.7 }],
        sends: { reverb: -11, delay: -9 },
      },
    },
    effects: {
      profile: 'riser-fx',
      knobs: { tone: 0.58, decay: 0.56, color: 0.2, space: 0.9 },
      channel: {
        level: -4.5,
        pan: 0,
        mute: false,
        duck: 2,
        inserts: [{ type: 'highpass', frequency: 32, Q: 0.7 }],
        sends: { reverb: -6, delay: -12 },
      },
    },
  },
  groups: { rhythm: { level: 0 } },
  returns: {
    reverb: { level: 0, decay: 3.4 },
    delay: { level: 0, steps: 3, feedback: 0.4, reverb: -10 },
  },
  master: { level: -2 },
}
