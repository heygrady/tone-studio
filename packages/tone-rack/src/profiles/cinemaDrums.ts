import type { Drum, DrumProfile } from './types.js'

/** Deep cinematic taiko/industrial tom with tight punch and resonant low tail. */
const taiko = (hz: number, pan: number): Drum => ({
  level: -0.5,
  pan,
  drive: 2,
  layers: [
    { source: { sine: [hz * 2.1, hz], fall: 0.055 }, level: 1, decay: 0.22 },
    { source: 'noise', level: 0.45, decay: 0.015, below: 2200 },
    {
      source: 'noise',
      level: 0.3,
      decay: 0.28,
      gate: 0.24,
      above: hz * 2.5,
      below: hz * 8,
    },
  ],
})

const hat = (decay: number, level: number, pan: number): Drum => ({
  level,
  pan,
  drive: 2.0,
  layers: [
    { source: { metal: 610 }, level: 1, decay, above: 4600, below: 11500 },
    { source: 'noise', level: 0.6, decay, above: 5000, below: 11500 },
    {
      source: { metal: 820 },
      level: 0.65,
      decay: 0.012,
      above: 2800,
      below: 8800,
    },
  ],
})

export const cinemaDrums: DrumProfile = {
  kind: 'drums',
  description:
    'Heavy cinematic taiko kick and toms with crisp industrial snare and hats',
  range: [36, 70],
  level: -4.5,
  drums: {
    kick: {
      level: 0,
      drive: 2.1,
      layers: [
        { source: { sine: [185, 39], fall: 0.036 }, level: 1, decay: 0.19 },
        { source: 'noise', level: 0.55, decay: 0.005, below: 3200 },
      ],
    },
    snare: {
      level: -0.5,
      drive: 1.4,
      layers: [
        { source: { sine: [245, 165], fall: 0.018 }, level: 0.9, decay: 0.065 },
        {
          source: { sine: [380, 310], fall: 0.02 },
          level: 0.36,
          decay: 0.045,
        },
        { source: 'noise', level: 0.92, decay: 0.06, above: 1100 },
        // Early reflection burst (12ms pre-delay, gated cleanly at 0.21s)
        {
          source: 'noise',
          level: 0.55,
          decay: 0.42,
          wait: 0.012,
          gate: 0.21,
          above: 1100,
          below: 5800,
        },
        // Gated plate wash (22ms pre-delay, sharp cutoff at 0.23s)
        {
          source: 'noise',
          level: 0.42,
          decay: 0.58,
          wait: 0.022,
          gate: 0.23,
          above: 1600,
          below: 4800,
        },
      ],
    },
    clap: {
      level: -1.5,
      drive: 2.0,
      layers: [0, 0.009, 0.019, 0.028].map((wait) => ({
        source: 'noise',
        level: 1,
        decay: wait === 0.028 ? 0.055 : 0.004,
        wait,
        above: 1000,
        below: 2600,
      })),
    },
    rim: {
      level: -2.5,
      pan: -0.22,
      layers: [
        { source: { sine: [1050, 920], fall: 0.008 }, level: 1, decay: 0.01 },
        { source: 'noise', level: 0.35, decay: 0.01, above: 900 },
      ],
    },
    hat: hat(0.038, -2.5, 0.18),
    open: hat(0.18, -2.0, 0.22),
    tomhi: taiko(140, -0.55),
    tommid: taiko(98, 0),
    tomlo: taiko(66, 0.55),
    crash: {
      level: -2.5,
      pan: -0.15,
      drive: 1.6,
      layers: [
        {
          source: 'noise',
          level: 1.0,
          decay: 0.55,
          above: 1600,
          below: 8600,
        },
        {
          source: 'noise',
          level: 0.78,
          decay: 0.6,
          above: 4000,
          below: 11000,
        },
        {
          source: 'noise',
          level: 0.7,
          decay: 0.06,
          above: 2200,
          below: 9800,
        },
        {
          source: { metal: 740 },
          level: 0.15,
          decay: 0.055,
          above: 3600,
          below: 9600,
        },
      ],
    },
    ride: {
      level: -2.0,
      pan: -0.25,
      drive: 1.6,
      layers: [
        {
          source: 'noise',
          level: 0.8,
          decay: 0.32,
          above: 3400,
          below: 10500,
        },
        {
          source: { metal: 680 },
          level: 0.38,
          decay: 0.14,
          above: 3400,
          below: 9800,
        },
        {
          source: { sine: [3500, 3100], fall: 0.006 },
          level: 0.32,
          decay: 0.012,
        },
      ],
    },
    shaker: {
      level: -3.0,
      pan: -0.4,
      drive: 1.8,
      layers: [
        { source: 'noise', level: 1, decay: 0.028, above: 3800, below: 10500 },
      ],
    },
    tamb: {
      level: -2.5,
      pan: 0.4,
      drive: 1.8,
      layers: [
        {
          source: { metal: 2100 },
          level: 1,
          decay: 0.045,
          above: 4000,
          below: 10500,
        },
        {
          source: 'noise',
          level: 0.3,
          decay: 0.045,
          above: 4000,
          below: 10500,
        },
      ],
    },
    cowbell: {
      level: -2.5,
      pan: 0.3,
      layers: [
        {
          source: { metal: 590 },
          level: 1,
          decay: 0.065,
          above: 550,
          below: 1800,
        },
      ],
    },
  },
}
