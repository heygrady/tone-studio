import type { Rig } from '../session.js'

/**
 * Hybrid orchestral-electronic rig: deep sub-drone layered with warm Moog
 * mid-bass, bowed hybrid strings in the rear hall, resonant modular arp panned
 * left-mid, and singing analog brass sitting front-center-right.
 */
export const tron: Rig = {
  parts: {
    drums: {
      profile: 'cinema-drums',
      knobs: { tone: 0.62, decay: 0.56, color: 0.14, space: 1 },
      channel: {
        level: -3,
        pan: 0,
        mute: false,
        group: 'rhythm',
        duck: 0,
        crush: 0.28,
        eq: { lowDb: 2, highDb: 1.5 },
        sends: { reverb: -11 },
      },
    },
    bass: {
      profile: 'sub-drone',
      knobs: { tone: 0.48, decay: 0.56, color: 0.2, space: 0.05 },
      channel: {
        level: -1.5,
        pan: 0,
        mute: false,
        group: 'rhythm',
        duck: 5.5,
        grit: 0.15,
        eq: { lowDb: 1, midDb: -1.5, midHz: 320 },
        sends: {},
      },
    },
    chords: {
      profile: 'hybrid-strings',
      knobs: { tone: 0.52, decay: 0.62, color: 0.05, space: 1 },
      channel: {
        level: -7,
        pan: 0,
        mute: false,
        duck: 7,
        eq: { midDb: -2.5, midHz: 300, highDb: 1 },
        inserts: [
          { type: 'highpass', frequency: 240, Q: 0.7 },
          { type: 'lowpass', frequency: 3600, Q: 0.6 },
          {
            type: 'chorus',
            frequency: 0.42,
            delayTime: 4.0,
            depth: 0.45,
            wet: 0.2,
          },
        ],
        sends: { reverb: -4.5, delay: -15 },
      },
    },
    arp: {
      profile: 'modular-arp',
      knobs: { tone: 0.62, decay: 0.46, color: 0.14, space: 0.9 },
      channel: {
        level: -3.5,
        pan: -0.56,
        mute: false,
        duck: 3,
        eq: { midDb: -1.5, midHz: 350, highDb: 1.5 },
        inserts: [{ type: 'highpass', frequency: 260, Q: 0.7 }],
        sends: { reverb: -9, delay: -6.5 },
      },
    },
    lead: {
      profile: 'analog-brass',
      knobs: { tone: 0.6, decay: 0.58, color: 0.2, space: 0.78 },
      channel: {
        level: -4,
        pan: 0.24,
        mute: false,
        duck: 2,
        eq: { midDb: 1.5, midHz: 2800, highDb: 1 },
        inserts: [{ type: 'highpass', frequency: 300, Q: 0.7 }],
        sends: { reverb: -10.5, delay: -9 },
      },
    },
    effects: {
      profile: 'riser-fx',
      knobs: { tone: 0.6, decay: 0.55, color: 0.18, space: 0.9 },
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
  layers: {
    'bass-bite': {
      role: 'bass',
      transpose: 0,
      profile: 'moog-bass',
      knobs: { tone: 0.58, decay: 0.48, color: 0.22, space: 0.1 },
      channel: {
        level: -4.5,
        pan: 0,
        mute: false,
        group: 'rhythm',
        duck: 7,
        eq: { midDb: -2.5, midHz: 300, highDb: 1 },
        inserts: [{ type: 'highpass', frequency: 95, Q: 0.7 }],
        sends: {},
      },
    },
  },
  groups: { rhythm: { level: 0 } },
  returns: {
    reverb: { level: 0, decay: 3.8 },
    delay: { level: 0, steps: 3, feedback: 0.36, reverb: -10 },
  },
  master: { level: -5.5 },
}
