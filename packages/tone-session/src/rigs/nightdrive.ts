import type { Rig } from '../session.js'

/**
 * Nocturnal neon-highway Night Drive rig: true gated-reverb 80s snare,
 * punchy DX7 FM bass engine, lush Juno-chorused strings halo, warm mid-register
 * modular arp, and singing analog brass in a silky hall reverb.
 */
export const nightdrive: Rig = {
  parts: {
    drums: {
      profile: 'gated-80s',
      knobs: { tone: 0.6, decay: 0.55, color: 0.1, space: 1 },
      channel: {
        level: -2.5,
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
      profile: 'fm-bass',
      knobs: { tone: 0.52, decay: 0.55, color: 0.2, space: 0.05 },
      channel: {
        level: -1.5,
        pan: 0,
        mute: false,
        group: 'rhythm',
        duck: 7.5,
        grit: 0.15,
        eq: { lowDb: 1, midDb: -1.5, midHz: 320 },
        sends: {},
      },
    },
    chords: {
      profile: 'cinema-strings',
      knobs: { tone: 0.5, decay: 0.62, color: 0, space: 1 },
      channel: {
        level: -7,
        pan: 0,
        mute: false,
        duck: 7,
        eq: { midDb: -2.5, midHz: 300, highDb: 1 },
        inserts: [
          { type: 'highpass', frequency: 240, Q: 0.7 },
          { type: 'lowpass', frequency: 3500, Q: 0.6 },
          {
            type: 'chorus',
            frequency: 0.45,
            delayTime: 3.8,
            depth: 0.45,
            wet: 0.22,
          },
        ],
        sends: { reverb: -4.5, delay: -14 },
      },
    },
    arp: {
      profile: 'modular-arp',
      knobs: { tone: 0.62, decay: 0.48, color: 0.12, space: 0.9 },
      channel: {
        level: -3,
        pan: -0.54,
        mute: false,
        duck: 3,
        eq: { midDb: -1.5, midHz: 350, highDb: 1.5 },
        inserts: [{ type: 'highpass', frequency: 260, Q: 0.7 }],
        sends: { reverb: -9, delay: -6.5 },
      },
    },
    lead: {
      profile: 'analog-brass',
      knobs: { tone: 0.58, decay: 0.58, color: 0.2, space: 0.78 },
      channel: {
        level: -4,
        pan: 0.25,
        mute: false,
        duck: 2,
        eq: { midDb: 1.5, midHz: 2800, highDb: 1 },
        inserts: [{ type: 'highpass', frequency: 300, Q: 0.7 }],
        sends: { reverb: -10, delay: -9 },
      },
    },
    effects: {
      profile: 'riser-fx',
      knobs: { tone: 0.62, decay: 0.52, color: 0.15, space: 0.85 },
      channel: {
        level: -5,
        pan: 0,
        mute: false,
        duck: 2,
        inserts: [{ type: 'highpass', frequency: 32, Q: 0.7 }],
        sends: { reverb: -7, delay: -10 },
      },
    },
  },
  groups: { rhythm: { level: 0 } },
  returns: {
    reverb: { level: 0, decay: 3.6 },
    delay: { level: 0, steps: 3, feedback: 0.34, reverb: -10 },
  },
  master: { level: -5.5 },
}
