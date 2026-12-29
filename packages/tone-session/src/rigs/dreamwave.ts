import type { Rig } from '../session.js'

/**
 * Warm nocturnal VHS dreamwave rig: fat Moog bass, lush chorused pads,
 * shimmering bell arps, soft analog brass, and pillowy gated 80s drums.
 */
export const dreamwave: Rig = {
  parts: {
    drums: {
      profile: 'gated-80s',
      knobs: { tone: 0.48, decay: 0.52, color: 0.08, space: 1 },
      channel: {
        level: -3.5,
        pan: 0,
        mute: false,
        group: 'rhythm',
        duck: 0,
        crush: 0.18,
        eq: { lowDb: 1.5, highDb: 0.5 },
        sends: { reverb: -10 },
      },
    },
    bass: {
      profile: 'moog-bass',
      knobs: { tone: 0.5, decay: 0.56, color: 0.16, space: 0.08 },
      channel: {
        level: -1.5,
        pan: 0,
        mute: false,
        group: 'rhythm',
        duck: 4.5,
        grit: 0.15,
        eq: { lowDb: 1, midDb: -1.5, midHz: 320 },
        sends: {},
      },
    },
    chords: {
      profile: 'warm-pad',
      knobs: { tone: 0.48, decay: 0.65, color: 0.06, space: 1 },
      channel: {
        level: -6.5,
        pan: 0,
        mute: false,
        duck: 7,
        eq: { midDb: -2.5, midHz: 300, highDb: 1 },
        inserts: [
          { type: 'highpass', frequency: 240, Q: 0.7 },
          { type: 'lowpass', frequency: 3200, Q: 0.6 },
          {
            type: 'chorus',
            frequency: 0.5,
            delayTime: 4.2,
            depth: 0.5,
            wet: 0.3,
          },
        ],
        sends: { reverb: -4, delay: -12 },
      },
    },
    arp: {
      profile: 'dream-bell',
      knobs: { tone: 0.58, decay: 0.58, color: 0.05, space: 0.95 },
      channel: {
        level: -3.5,
        pan: -0.52,
        mute: false,
        duck: 2,
        eq: { midDb: -1.5, midHz: 350, highDb: 1.5 },
        inserts: [{ type: 'highpass', frequency: 260, Q: 0.7 }],
        sends: { reverb: -7, delay: -6 },
      },
    },
    lead: {
      profile: 'analog-brass',
      knobs: { tone: 0.56, decay: 0.62, color: 0.14, space: 0.84 },
      channel: {
        level: -4,
        pan: 0.22,
        mute: false,
        duck: 2,
        eq: { midDb: 1.5, midHz: 2800, highDb: 1 },
        inserts: [{ type: 'highpass', frequency: 300, Q: 0.7 }],
        sends: { reverb: -9, delay: -8 },
      },
    },
    effects: {
      profile: 'riser-fx',
      knobs: { tone: 0.54, decay: 0.58, color: 0.1, space: 0.9 },
      channel: {
        level: -5.5,
        pan: 0,
        mute: false,
        duck: 2,
        inserts: [{ type: 'highpass', frequency: 32, Q: 0.7 }],
        sends: { reverb: -6, delay: -10 },
      },
    },
  },
  groups: { rhythm: { level: 0 } },
  returns: {
    reverb: { level: 0, decay: 4 },
    delay: { level: 0, steps: 3, feedback: 0.38, reverb: -9 },
  },
  master: { level: -5.5 },
}
