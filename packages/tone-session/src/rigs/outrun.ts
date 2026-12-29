import type { Rig } from '../session.js'

/**
 * Kick and bass in front, the pads behind them, the arpeggio wide and the lead on
 * top, all in one room.
 */
export const outrun: Rig = {
  parts: {
    drums: {
      profile: 'gated-80s',
      knobs: { tone: 0.58, decay: 0.5, color: 0, space: 1 },
      channel: {
        level: -3,
        pan: 0,
        mute: false,
        group: 'rhythm',
        duck: 0,
        crush: 0.28,
        eq: { lowDb: 2, highDb: 1.5 },
        sends: { reverb: -13 },
      },
    },
    bass: {
      profile: 'rolling-saw',
      knobs: { tone: 0.55, decay: 0.5, color: 0.35, space: 0 },
      channel: {
        level: -1.5,
        pan: 0,
        mute: false,
        group: 'rhythm',
        duck: 8.5,
        grit: 0.15,
        eq: { lowDb: 1, midDb: -1.5, midHz: 320 },
        sends: {},
      },
    },
    chords: {
      profile: 'warm-pad',
      knobs: { tone: 0.52, decay: 0.5, color: 0, space: 1 },
      channel: {
        level: -7.5,
        pan: 0,
        mute: false,
        duck: 8,
        eq: { midDb: -2.5, midHz: 300, highDb: 1 },
        inserts: [
          { type: 'highpass', frequency: 240, Q: 0.7 },
          { type: 'lowpass', frequency: 4000, Q: 0.6 },
          {
            type: 'chorus',
            frequency: 0.4,
            delayTime: 3.2,
            depth: 0.35,
            wet: 0.12,
          },
        ],
        sends: { reverb: -7.5, delay: -14 },
      },
    },
    arp: {
      profile: 'glass-pluck',
      knobs: { tone: 0.62, decay: 0.5, color: 0, space: 0.9 },
      channel: {
        level: -3,
        pan: -0.55,
        mute: false,
        duck: 3,
        eq: { midDb: -1.5, midHz: 350, highDb: 1.5 },
        inserts: [{ type: 'highpass', frequency: 260, Q: 0.7 }],
        sends: { reverb: -11, delay: -7 },
      },
    },
    lead: {
      profile: 'neon-lead',
      knobs: { tone: 0.62, decay: 0.5, color: 0.25, space: 0.72 },
      channel: {
        level: -3.5,
        pan: 0.26,
        mute: false,
        duck: 0,
        eq: { midDb: 1.5, midHz: 2800, highDb: 1 },
        inserts: [{ type: 'highpass', frequency: 300, Q: 0.7 }],
        sends: { reverb: -12, delay: -9 },
      },
    },
    effects: {
      profile: 'riser-fx',
      knobs: { tone: 0.68, decay: 0.48, color: 0.12, space: 0.8 },
      channel: {
        level: -5.5,
        pan: 0,
        mute: false,
        duck: 2,
        inserts: [{ type: 'highpass', frequency: 32, Q: 0.7 }],
        sends: { reverb: -8, delay: -10 },
      },
    },
  },
  groups: { rhythm: { level: 0 } },
  returns: {
    reverb: { level: 0, decay: 2.6 },
    delay: { level: 0, steps: 3, feedback: 0.32, reverb: -11 },
  },
  master: { level: -5.5 },
}
