import type { Drum, DrumProfile } from './types.js'

/** Punchy TR-909 house/arcade tom with brisk pitch drop. */
const tom = (hz: number, pan: number): Drum => ({
  level: -4.5,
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
    { source: { metal: 560 }, level: 0.9, decay, above: 6800 },
    { source: 'noise', level: 0.75, decay, above: 8200 },
  ],
})

export const tr909: DrumProfile = {
  kind: 'drums',
  description:
    'High-drive punchy 909 arcade kick, cracking snare and sizzling bright hats',
  range: [36, 70],
  level: -6,
  drums: {
    kick: {
      level: -1.5,
      drive: 2.3,
      layers: [
        { source: { sine: [260, 52], fall: 0.026 }, level: 1, decay: 0.15 },
        { source: 'noise', level: 0.65, decay: 0.004, below: 4800 },
      ],
    },
    snare: {
      level: -1,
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
      level: -1.5,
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
      level: -11,
      pan: -0.2,
      layers: [
        { source: { sine: [1150, 980], fall: 0.007 }, level: 1, decay: 0.012 },
        { source: 'noise', level: 0.4, decay: 0.009, above: 900 },
      ],
    },
    hat: hat(0.022, -5.5, 0.18),
    open: hat(0.2, -8, 0.22),
    tomhi: tom(185, -0.55),
    tommid: tom(132, 0),
    tomlo: tom(92, 0.55),
    crash: {
      level: -6,
      pan: -0.15,
      drive: 2.0,
      layers: [
        { source: { metal: 490 }, level: 0.45, decay: 0.72, above: 4500 },
        { source: 'noise', level: 0.75, decay: 0.68, above: 4800 },
      ],
    },
    ride: {
      level: -6,
      pan: -0.25,
      drive: 1.9,
      layers: [
        { source: { metal: 710 }, level: 1, decay: 0.36, above: 5000 },
        { source: 'noise', level: 0.28, decay: 0.06, above: 5200 },
      ],
    },
    shaker: {
      level: -10.5,
      pan: -0.4,
      drive: 1.8,
      layers: [{ source: 'noise', level: 1, decay: 0.03, above: 7200 }],
    },
    tamb: {
      level: -10,
      pan: 0.4,
      drive: 1.8,
      layers: [
        { source: { metal: 2150 }, level: 1, decay: 0.055, above: 7000 },
        { source: 'noise', level: 0.35, decay: 0.05, above: 7000 },
      ],
    },
    cowbell: {
      level: -15,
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
