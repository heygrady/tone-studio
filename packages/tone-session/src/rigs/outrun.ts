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
        sends: { reverb: -13 },
      },
    },
    bass: {
      profile: 'rolling-saw',
      knobs: { tone: 0.55, decay: 0.5, color: 0.35, space: 0 },
      channel: {
        level: 2.5,
        pan: 0,
        mute: false,
        group: 'rhythm',
        duck: 7,
        sends: { reverb: -28 },
      },
    },
    chords: {
      profile: 'warm-pad',
      knobs: { tone: 0.68, decay: 0.5, color: 0, space: 1 },
      channel: {
        level: -12.5,
        pan: 0,
        mute: false,
        duck: 8,
        sends: { reverb: -7, delay: -14 },
      },
    },
    arp: {
      profile: 'glass-pluck',
      knobs: { tone: 0.68, decay: 0.5, color: 0, space: 0.9 },
      channel: {
        level: -6.5,
        pan: -0.45,
        mute: false,
        duck: 3,
        sends: { reverb: -10, delay: -6 },
      },
    },
    lead: {
      profile: 'neon-lead',
      knobs: { tone: 0.65, decay: 0.5, color: 0.25, space: 0.75 },
      channel: {
        level: -3.5,
        pan: 0.3,
        mute: false,
        duck: 0,
        sends: { reverb: -9, delay: -9 },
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
        sends: { reverb: -7, delay: -10 },
      },
    },
  },
  groups: { rhythm: { level: 0 } },
  returns: {
    reverb: { level: 0, decay: 2.6 },
    delay: { level: 0, steps: 3, feedback: 0.32, reverb: -11 },
  },
  master: { level: -4 },
}
