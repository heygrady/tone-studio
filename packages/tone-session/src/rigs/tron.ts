import type { Rig } from '../session.js'

/**
 * Hybrid orchestral-electronic rig: deep sub-drone layered with warm Moog
 * mid-bass, bowed hybrid strings doubled with shimmering cinema-strings via
 * `rig.layers`, resonant modular arp, and singing analog brass.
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
        sends: { reverb: -11 },
      },
    },
    bass: {
      profile: 'sub-drone',
      knobs: { tone: 0.48, decay: 0.56, color: 0.2, space: 0.05 },
      channel: {
        level: 0.5,
        pan: 0,
        mute: false,
        group: 'rhythm',
        duck: 6,
        sends: { reverb: -28 },
      },
    },
    chords: {
      profile: 'hybrid-strings',
      knobs: { tone: 0.64, decay: 0.62, color: 0.05, space: 1 },
      channel: {
        level: -11,
        pan: 0,
        mute: false,
        duck: 7,
        sends: { reverb: -5, delay: -15 },
      },
    },
    arp: {
      profile: 'modular-arp',
      knobs: { tone: 0.68, decay: 0.46, color: 0.14, space: 0.9 },
      channel: {
        level: -7.5,
        pan: -0.42,
        mute: false,
        duck: 3,
        sends: { reverb: -9, delay: -6 },
      },
    },
    lead: {
      profile: 'analog-brass',
      knobs: { tone: 0.66, decay: 0.58, color: 0.2, space: 0.82 },
      channel: {
        level: -4,
        pan: 0.28,
        mute: false,
        duck: 2,
        sends: { reverb: -8, delay: -9 },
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
        sends: { reverb: -5, delay: -12 },
      },
    },
  },
  layers: {
    'strings-halo': {
      role: 'chords',
      transpose: 0,
      profile: 'cinema-strings',
      knobs: { tone: 0.72, decay: 0.65, color: 0, space: 1 },
      channel: {
        level: -14.5,
        pan: 0,
        mute: false,
        duck: 8,
        sends: { reverb: -4, delay: -14 },
      },
    },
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
        duck: 6,
        inserts: [{ type: 'highpass', frequency: 95, Q: 0.7 }],
        sends: { reverb: -24 },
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
