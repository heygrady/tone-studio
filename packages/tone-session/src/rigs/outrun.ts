import type { Rig } from '../session.js'

/**
 * Kick and bass in front, the pads behind them, the arpeggio wide and the lead on
 * top, all in one room.
 *
 * The first one, set by numbers alone. Nobody has judged it yet.
 */
export const outrun: Rig = {
  parts: {
    drums: {
      profile: 'gated-80s',
      knobs: { tone: 0.5, decay: 0.5, color: 0, space: 1 },
      channel: {
        level: -3,
        pan: 0,
        mute: false,
        group: 'rhythm',
        duck: 0,
        sends: { reverb: -16 },
      },
    },
    bass: {
      profile: 'rolling-saw',
      knobs: { tone: 0.5, decay: 0.5, color: 0.35, space: 0 },
      channel: {
        level: -0.5,
        pan: 0,
        mute: false,
        group: 'rhythm',
        duck: 7,
        sends: { reverb: -30 },
      },
    },
    chords: {
      profile: 'warm-pad',
      knobs: { tone: 0.5, decay: 0.5, color: 0, space: 0.6 },
      channel: {
        level: -10,
        pan: 0,
        mute: false,
        duck: 8,
        sends: { reverb: -8 },
      },
    },
    arp: {
      profile: 'glass-pluck',
      knobs: { tone: 0.5, decay: 0.5, color: 0, space: 0.6 },
      channel: {
        level: -7,
        pan: -0.22,
        mute: false,
        duck: 3,
        sends: { reverb: -11, delay: -11 },
      },
    },
    lead: {
      profile: 'neon-lead',
      knobs: { tone: 0.5, decay: 0.5, color: 0.25, space: 0.4 },
      channel: {
        level: -3.5,
        pan: 0.1,
        mute: false,
        duck: 0,
        sends: { reverb: -11, delay: -13 },
      },
    },
  },
  groups: { rhythm: { level: 0 } },
  returns: {
    reverb: { level: 0, decay: 2.6 },
    delay: { level: 0, steps: 3, feedback: 0.35, reverb: -12 },
  },
  master: { level: -1.5 },
}
