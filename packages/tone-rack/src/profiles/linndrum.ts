import type { Drum, DrumProfile } from './types.js'

/** Crisp dry LinnDrum-style tom with punchy attack and zero gate wash. */
const tom = (hz: number, pan: number): Drum => ({
  level: -0.5,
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
    { source: { metal: 590 }, level: 1, decay, above: 4400, below: 11500 },
    { source: 'noise', level: 0.55, decay, above: 4800, below: 11200 },
    {
      source: { metal: 780 },
      level: 0.65,
      decay: 0.012,
      above: 2600,
      below: 8500,
    },
  ],
})

export const linndrum: DrumProfile = {
  kind: 'drums',
  description:
    'Dry punchy wooden kick, crisp un-gated snare, iconic clap and bright hats',
  range: [36, 70],
  level: -2.5,
  drums: {
    kick: {
      level: 0,
      drive: 1.6,
      layers: [
        { source: { sine: [220, 54], fall: 0.024 }, level: 1, decay: 0.11 },
        { source: 'noise', level: 0.65, decay: 0.005, below: 4200 },
      ],
    },
    snare: {
      level: -0.5,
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
      level: -1.0,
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
      level: -2.0,
      pan: -0.2,
      layers: [
        { source: { sine: [980, 880], fall: 0.008 }, level: 1, decay: 0.014 },
        { source: 'noise', level: 0.35, decay: 0.01, above: 700 },
      ],
    },
    hat: hat(0.044, -2.5, 0.18),
    open: hat(0.2, -2.0, 0.22),
    tomhi: tom(175, -0.55),
    tommid: tom(128, 0),
    tomlo: tom(92, 0.55),
    crash: {
      level: -2.5,
      pan: -0.15,
      drive: 1.6,
      layers: [
        {
          source: 'noise',
          level: 1.0,
          decay: 0.48,
          above: 1900,
          below: 9200,
        },
        {
          source: 'noise',
          level: 0.75,
          decay: 0.55,
          above: 4400,
          below: 11500,
        },
        {
          source: 'noise',
          level: 0.7,
          decay: 0.05,
          above: 2600,
          below: 10200,
        },
        {
          source: { metal: 800 },
          level: 0.16,
          decay: 0.05,
          above: 4000,
          below: 10000,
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
          decay: 0.28,
          above: 3500,
          below: 10600,
        },
        {
          source: { metal: 650 },
          level: 0.38,
          decay: 0.14,
          above: 3400,
          below: 9800,
        },
        {
          source: { sine: [3400, 3000], fall: 0.006 },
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
        { source: 'noise', level: 1, decay: 0.03, above: 3600, below: 10500 },
      ],
    },
    tamb: {
      level: -2.5,
      pan: 0.4,
      drive: 1.8,
      layers: [
        {
          source: { metal: 2050 },
          level: 1,
          decay: 0.055,
          above: 3800,
          below: 10500,
        },
        {
          source: 'noise',
          level: 0.35,
          decay: 0.05,
          above: 3800,
          below: 10500,
        },
      ],
    },
    cowbell: {
      level: -2.5,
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
