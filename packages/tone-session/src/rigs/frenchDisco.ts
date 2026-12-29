import type { Rig } from '../session.js'

/**
 * Sophisticated French Disco / Nu-Disco rig (Chic, Daft Punk, Parcels, Todd
 * Terje): crisp LinnDrum four-on-the-floor, punchy slap bass, stereo auto-pan
 * Rhodes suitcase, Mu-Tron AutoWah Nile Rodgers funk Strat, disco organ lead,
 * and lush sweeping cinema strings.
 */
export const frenchDisco: Rig = {
  parts: {
    drums: {
      profile: 'linndrum',
      knobs: { tone: 0.66, decay: 0.42, color: 0.25, space: 0.55 },
      channel: {
        level: -5.5,
        pan: 0,
        mute: false,
        group: 'rhythm',
        duck: 0,
        crush: 0.16,
        eq: { lowDb: 1.5, highDb: 2.0 },
        sends: { reverb: -15, plate: -12 },
      },
    },
    bass: {
      profile: 'slap-bass',
      knobs: { tone: 0.62, decay: 0.46, color: 0.55, space: 0.08 },
      channel: {
        level: 0.0,
        pan: 0,
        mute: false,
        group: 'rhythm',
        duck: 4,
        grit: 0.18,
        eq: { lowDb: 1.0, midDb: -1.5, midHz: 340, highDb: 1.0 },
        sends: {},
      },
    },
    chords: {
      profile: 'rhodes-suitcase',
      knobs: { tone: 0.56, decay: 0.62, color: 0.42, space: 0.65 },
      channel: {
        level: -2.5,
        pan: -0.06,
        mute: false,
        duck: 4,
        eq: { midDb: -1.5, midHz: 360, highDb: 1.0 },
        inserts: [
          { type: 'highpass', frequency: 190, Q: 0.7 },
          {
            type: 'tremolo',
            frequency: 3.8,
            depth: 0.45,
            stereo: true,
            wet: 0.65,
          },
        ],
        sends: { reverb: -11, plate: -10, delay: -15 },
      },
    },
    arp: {
      profile: 'funk-strat',
      knobs: { tone: 0.74, decay: 0.28, color: 0.64, space: 0.45 },
      channel: {
        level: -3.0,
        pan: -0.45,
        mute: false,
        duck: 2,
        eq: { midDb: 0.5, midHz: 1800, highDb: 1.5 },
        inserts: [
          { type: 'highpass', frequency: 240, Q: 0.7 },
          {
            type: 'autowah',
            mode: 'bandpass',
            baseFrequency: 320,
            sensitivity: 0.65,
            Q: 3.0,
            wet: 0.55,
          },
        ],
        sends: { reverb: -14, plate: -11, delay: -13 },
      },
    },
    lead: {
      profile: 'disco-organ',
      knobs: { tone: 0.68, decay: 0.36, color: 0.72, space: 0.58 },
      channel: {
        level: 0.0,
        pan: 0.25,
        mute: false,
        duck: 2,
        eq: { midDb: 1.0, midHz: 2400, highDb: 1.0 },
        inserts: [{ type: 'highpass', frequency: 220, Q: 0.7 }],
        sends: { reverb: -12, plate: -10, delay: -11 },
      },
    },
    effects: {
      profile: 'disco-sweep',
      knobs: { tone: 0.68, decay: 0.48, color: 0.3, space: 0.78 },
      channel: {
        level: -5.0,
        pan: 0,
        mute: false,
        duck: 2,
        inserts: [{ type: 'highpass', frequency: 32, Q: 0.7 }],
        sends: { reverb: -8, delay: -12 },
      },
    },
  },
  layers: {
    'disco-strings': {
      role: 'chords',
      transpose: 12,
      profile: 'cinema-strings',
      knobs: { tone: 0.6, decay: 0.62, color: 0.15, space: 0.88 },
      channel: {
        level: -8.5,
        pan: 0.12,
        mute: false,
        duck: 4,
        eq: { highDb: 1.5 },
        inserts: [
          { type: 'highpass', frequency: 360, Q: 0.7 },
          {
            type: 'chorus',
            frequency: 0.55,
            delayTime: 3.4,
            depth: 0.5,
            wet: 0.35,
          },
        ],
        sends: { reverb: -7.5, plate: -9 },
      },
    },
  },
  groups: { rhythm: { level: 0 } },
  returns: {
    reverb: { level: -1, decay: 2.2 },
    plate: { level: -4, decay: 1.0 },
    delay: { level: -1, steps: 3, feedback: 0.34, reverb: -12 },
  },
  // -3.5 dB keeps the brightest station (open 18.5 kHz top, light tape) in the
  // same -16 LUFS band as the synthwave stations with real true-peak headroom.
  master: { level: -4.0 },
  masterProfile: {
    tapeDrive: 0.08,
    warmthLowpassHz: 18_500,
    compressor: {
      thresholdDb: -15,
      ratio: 2.2,
      attackSec: 0.015,
      releaseSec: 0.14,
    },
    reverbHighpassHz: 220,
    ceilingDb: -1,
  },
  mixPolicy: {
    allowBuildHpfSweep: true,
    allowTransitionFx: true,
    dryBass: true,
    counterPanArp: true,
  },
}
