import type { Rig } from '../session.js'

/**
 * 80s Space-Prog Synth-Rock rig (Shine On / Breathe / Time): wide-open dynamic
 * cinema drums, un-ducked Moog bass with warm room, Hammond B3 through a slow
 * Leslie 122 Rotary cabinet, chorus+phaser clean Strat arpeggios, and soaring
 * Gilmour lead through Big Muff fuzz, Small Stone phaser, and dotted-8th tape delay.
 */
export const spaceProg: Rig = {
  parts: {
    drums: {
      profile: 'cinema-drums',
      knobs: { tone: 0.54, decay: 0.62, color: 0.18, space: 0.85 },
      channel: {
        level: -6.0,
        pan: 0,
        mute: false,
        group: 'rhythm',
        duck: 0,
        crush: 0.12,
        eq: { lowDb: 1.5, highDb: 0.5 },
        sends: { reverb: -9.5, plate: -12 },
      },
    },
    bass: {
      profile: 'moog-bass',
      knobs: { tone: 0.46, decay: 0.68, color: 0.3, space: 0.25 },
      channel: {
        level: -0.5,
        pan: 0,
        mute: false,
        group: 'rhythm',
        duck: 0,
        grit: 0.1,
        eq: { lowDb: 1.5, midDb: -1.0, midHz: 300 },
        sends: { reverb: -18 },
      },
    },
    chords: {
      profile: 'hammond-b3',
      knobs: { tone: 0.58, decay: 0.52, color: 0.48, space: 0.72 },
      channel: {
        level: -5.5,
        pan: -0.1,
        mute: false,
        duck: 0,
        eq: { midDb: -1.0, midHz: 360, highDb: 0.5 },
        inserts: [
          { type: 'highpass', frequency: 140, Q: 0.7 },
          {
            type: 'rotary',
            speed: 'slow',
            depth: 0.72,
            wet: 0.78,
          },
        ],
        sends: { reverb: -7.5, plate: -10, delay: -14 },
      },
    },
    arp: {
      profile: 'pink-arp-guitar',
      knobs: { tone: 0.66, decay: 0.66, color: 0.42, space: 0.78 },
      channel: {
        level: -2,
        pan: -0.35,
        mute: false,
        duck: 0,
        eq: { highDb: 1.0 },
        inserts: [
          { type: 'highpass', frequency: 180, Q: 0.7 },
          {
            type: 'chorus',
            frequency: 0.6,
            delayTime: 3.8,
            depth: 0.55,
            wet: 0.45,
          },
          {
            type: 'phaser',
            frequency: 0.25,
            octaves: 2.5,
            baseFrequency: 280,
            feedback: 0.35,
            wet: 0.4,
          },
        ],
        sends: { reverb: -8.5, plate: -11, delay: -8.5 },
      },
    },
    lead: {
      profile: 'gilmour-lead',
      knobs: { tone: 0.62, decay: 0.84, color: 0.36, space: 0.76 },
      channel: {
        level: -1.0,
        pan: 0.14,
        mute: false,
        duck: 0,
        eq: { midDb: 1.5, midHz: 2200, highDb: 0.5 },
        inserts: [
          { type: 'highpass', frequency: 180, Q: 0.7 },
          {
            type: 'overdrive',
            mode: 'muff',
            drive: 0.52,
            tone: 0.55,
            wet: 0.62,
          },
          {
            type: 'phaser',
            frequency: 0.22,
            octaves: 2.0,
            baseFrequency: 260,
            feedback: 0.3,
            wet: 0.32,
          },
          {
            type: 'tapedelay',
            steps: 3,
            subdivision: '8n.',
            feedback: 0.42,
            toneHz: 2600,
            wet: 0.38,
          },
        ],
        sends: { reverb: -7.5, plate: -9, delay: -8 },
      },
    },
    effects: {
      profile: 'prog-wash',
      knobs: { tone: 0.52, decay: 0.66, color: 0.22, space: 0.92 },
      channel: {
        level: -5.5,
        pan: 0,
        mute: false,
        duck: 0,
        inserts: [{ type: 'highpass', frequency: 32, Q: 0.7 }],
        sends: { reverb: -6, delay: -10 },
      },
    },
  },
  groups: { rhythm: { level: 0 } },
  returns: {
    reverb: { level: 0, decay: 3.8 },
    plate: { level: -5, decay: 1.4 },
    delay: { level: -1, steps: 3, feedback: 0.42, reverb: -9 },
  },
  master: { level: -2 },
  masterProfile: {
    tapeDrive: 0.06,
    warmthLowpassHz: null,
    compressor: {
      thresholdDb: -18,
      ratio: 1.8,
      attackSec: 0.03,
      releaseSec: 0.24,
    },
    reverbHighpassHz: 140,
    ceilingDb: -1,
  },
  mixPolicy: {
    allowBuildHpfSweep: false,
    allowTransitionFx: false,
    dryBass: false,
    counterPanArp: false,
  },
}
