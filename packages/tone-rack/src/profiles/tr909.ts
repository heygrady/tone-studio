import type { Drum, DrumProfile } from './types.js'

/** Punchy TR-909 house/arcade tom with brisk pitch drop. */
const tom = (hz: number, pan: number): Drum => ({
  level: -0.5,
  pan,
  drive: 1.8,
  layers: [
    { source: { sine: [hz * 2.1, hz], fall: 0.035 }, level: 1, decay: 0.15 },
    {
      source: 'noise',
      level: 0.25,
      decay: 0.025,
      above: hz * 3,
      below: hz * 9,
    },
  ],
})

const hat = (decay: number, level: number, pan: number): Drum => ({
  level,
  pan,
  drive: 2.0,
  layers: [
    { source: { metal: 560 }, level: 0.9, decay, above: 4500, below: 11500 },
    { source: 'noise', level: 0.75, decay, above: 5000, below: 11500 },
    {
      source: { metal: 780 },
      level: 0.65,
      decay: 0.012,
      above: 2600,
      below: 8500,
    },
  ],
})

export const tr909: DrumProfile = {
  kind: 'drums',
  description:
    'High-drive punchy 909 arcade kick, cracking snare and sizzling bright hats',
  range: [36, 70],
  level: -3.5,
  drums: {
    kick: {
      level: 0,
      drive: 2.3,
      layers: [
        { source: { sine: [260, 52], fall: 0.026 }, level: 1, decay: 0.15 },
        { source: 'noise', level: 0.65, decay: 0.004, below: 4800 },
      ],
    },
    snare: {
      level: -0.5,
      drive: 1.65,
      layers: [
        { source: { sine: [275, 190], fall: 0.014 }, level: 0.9, decay: 0.05 },
        {
          source: 'noise',
          level: 1.0,
          decay: 0.11,
          above: 1300,
          below: 8800,
        },
      ],
    },
    clap: {
      level: -1.0,
      drive: 2.0,
      layers: [0, 0.008, 0.017, 0.025].map((wait) => ({
        source: 'noise',
        level: 1,
        decay: wait === 0.025 ? 0.095 : 0.004,
        wait,
        above: 950,
        below: 2800,
      })),
    },
    rim: {
      level: -2.5,
      pan: -0.2,
      layers: [
        { source: { sine: [1150, 980], fall: 0.007 }, level: 1, decay: 0.012 },
        { source: 'noise', level: 0.4, decay: 0.009, above: 900 },
      ],
    },
    hat: hat(0.046, -2.5, 0.18),
    open: hat(0.24, -2.0, 0.22),
    tomhi: tom(185, -0.55),
    tommid: tom(132, 0),
    tomlo: tom(92, 0.55),
    crash: {
      level: -2.5,
      pan: -0.15,
      drive: 1.6,
      layers: [
        {
          source: 'noise',
          level: 1.0,
          decay: 0.54,
          above: 1900,
          below: 9500,
        },
        {
          source: 'noise',
          level: 0.8,
          decay: 0.6,
          above: 4500,
          below: 11600,
        },
        {
          source: 'noise',
          level: 0.7,
          decay: 0.055,
          above: 2600,
          below: 10400,
        },
        {
          source: { metal: 820 },
          level: 0.16,
          decay: 0.055,
          above: 4000,
          below: 10200,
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
          level: 0.82,
          decay: 0.32,
          above: 3600,
          below: 10800,
        },
        {
          source: { metal: 710 },
          level: 0.38,
          decay: 0.14,
          above: 3600,
          below: 10000,
        },
        {
          source: { sine: [3600, 3150], fall: 0.006 },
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
        { source: 'noise', level: 1, decay: 0.032, above: 3800, below: 10500 },
      ],
    },
    tamb: {
      level: -2.5,
      pan: 0.4,
      drive: 1.8,
      layers: [
        {
          source: { metal: 2150 },
          level: 1,
          decay: 0.055,
          above: 4000,
          below: 10500,
        },
        {
          source: 'noise',
          level: 0.35,
          decay: 0.05,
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
          source: { metal: 610 },
          level: 1,
          decay: 0.08,
          above: 580,
          below: 1950,
        },
      ],
    },
  },
}
