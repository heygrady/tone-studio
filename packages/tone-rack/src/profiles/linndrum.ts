import type { Drum, DrumProfile } from './types.js'

/** Crisp dry LinnDrum-style tom with punchy attack and zero gate wash. */
const tom = (hz: number, pan: number): Drum => ({
  level: -5,
  pan,
  drive: 1.3,
  layers: [
    { source: { sine: [hz * 1.75, hz], fall: 0.038 }, level: 1, decay: 0.14 },
    {
      source: 'noise',
      level: 0.25,
      decay: 0.04,
      above: hz * 3,
      below: hz * 8,
    },
  ],
})

const hat = (decay: number, level: number, pan: number): Drum => ({
  level,
  pan,
  drive: 2.0,
  layers: [
    { source: { metal: 590 }, level: 1, decay, above: 7200 },
    { source: 'noise', level: 0.55, decay, above: 7600 },
  ],
})

export const linndrum: DrumProfile = {
  kind: 'drums',
  description:
    'Dry punchy wooden kick, crisp un-gated snare, iconic clap and bright hats',
  range: [36, 70],
  level: -4.5,
  drums: {
    kick: {
      level: -2,
      drive: 1.6,
      layers: [
        { source: { sine: [220, 54], fall: 0.024 }, level: 1, decay: 0.11 },
        { source: 'noise', level: 0.65, decay: 0.005, below: 4200 },
      ],
    },
    snare: {
      level: -1,
      drive: 1.4,
      layers: [
        {
          source: { sine: [280, 195], fall: 0.014 },
          level: 0.95,
          decay: 0.055,
        },
        {
          source: { sine: [440, 350], fall: 0.015 },
          level: 0.45,
          decay: 0.04,
        },
        {
          source: 'noise',
          level: 1.0,
          decay: 0.085,
          above: 1200,
          below: 7200,
        },
      ],
    },
    clap: {
      level: -1.5,
      drive: 2.0,
      layers: [0, 0.009, 0.018, 0.027].map((wait) => ({
        source: 'noise',
        level: 1,
        decay: wait === 0.027 ? 0.075 : 0.004,
        wait,
        above: 1000,
        below: 2600,
      })),
    },
    rim: {
      level: -10,
      pan: -0.2,
      layers: [
        { source: { sine: [980, 880], fall: 0.008 }, level: 1, decay: 0.014 },
        { source: 'noise', level: 0.35, decay: 0.01, above: 700 },
      ],
    },
    hat: hat(0.02, -4.5, 0.18),
    open: hat(0.14, -6.5, 0.22),
    tomhi: tom(175, -0.55),
    tommid: tom(128, 0),
    tomlo: tom(92, 0.55),
    crash: {
      level: -5.5,
      pan: -0.15,
      drive: 2.0,
      layers: [
        { source: { metal: 460 }, level: 0.5, decay: 0.55, above: 4200 },
        { source: 'noise', level: 0.65, decay: 0.5, above: 4200 },
      ],
    },
    ride: {
      level: -6,
      pan: -0.25,
      drive: 1.9,
      layers: [
        { source: { metal: 650 }, level: 1, decay: 0.32, above: 4400 },
        { source: 'noise', level: 0.2, decay: 0.05, above: 4400 },
      ],
    },
    shaker: {
      level: -10.5,
      pan: -0.4,
      drive: 1.8,
      layers: [{ source: 'noise', level: 1, decay: 0.028, above: 6400 }],
    },
    tamb: {
      level: -10,
      pan: 0.4,
      drive: 1.8,
      layers: [
        { source: { metal: 2050 }, level: 1, decay: 0.055, above: 6400 },
        { source: 'noise', level: 0.35, decay: 0.05, above: 6400 },
      ],
    },
    cowbell: {
      level: -15,
      pan: 0.3,
      layers: [
        {
          source: { metal: 580 },
          level: 1,
          decay: 0.08,
          above: 540,
          below: 1850,
        },
      ],
    },
  },
}
