import type { Drum, DrumProfile } from './types.js'

/** Iconic Simmons SDS-V electronic hex tom with steep dramatic pitch sweep. */
const hexTom = (hz: number, pan: number): Drum => ({
  level: -0.5,
  pan,
  drive: 1.9,
  layers: [
    { source: { sine: [hz * 3.1, hz], fall: 0.068 }, level: 1, decay: 0.2 },
    {
      source: 'noise',
      level: 0.42,
      decay: 0.025,
      above: hz * 4,
      below: hz * 11,
    },
  ],
})

const hat = (decay: number, level: number, pan: number): Drum => ({
  level,
  pan,
  drive: 2.0,
  layers: [
    { source: { metal: 660 }, level: 1, decay, above: 4500, below: 11500 },
    { source: 'noise', level: 0.45, decay, above: 4800, below: 11000 },
    {
      source: { metal: 820 },
      level: 0.65,
      decay: 0.012,
      above: 2700,
      below: 8600,
    },
  ],
})

export const simmonsHex: DrumProfile = {
  kind: 'drums',
  description:
    'Iconic pitched-sweep electronic hex toms and resonant synth snare',
  range: [36, 70],
  level: -3.5,
  drums: {
    kick: {
      level: 0,
      drive: 1.85,
      layers: [
        { source: { sine: [280, 48], fall: 0.032 }, level: 1, decay: 0.14 },
        { source: 'noise', level: 0.48, decay: 0.005, below: 3600 },
      ],
    },
    snare: {
      level: -0.5,
      drive: 1.55,
      layers: [
        { source: { sine: [410, 175], fall: 0.028 }, level: 0.95, decay: 0.09 },
        {
          source: 'noise',
          level: 0.85,
          decay: 0.075,
          above: 1100,
          below: 6400,
        },
        {
          source: 'noise',
          level: 0.4,
          decay: 0.35,
          wait: 0.015,
          gate: 0.18,
          above: 1300,
          below: 5200,
        },
      ],
    },
    clap: {
      level: -1.5,
      drive: 2.0,
      layers: [0, 0.01, 0.02, 0.029].map((wait) => ({
        source: 'noise',
        level: 1,
        decay: wait === 0.029 ? 0.065 : 0.004,
        wait,
        above: 950,
        below: 2300,
      })),
    },
    rim: {
      level: -2.5,
      pan: -0.2,
      layers: [
        { source: { sine: [1300, 900], fall: 0.012 }, level: 1, decay: 0.014 },
      ],
    },
    hat: hat(0.042, -2.5, 0.18),
    open: hat(0.2, -2.0, 0.22),
    tomhi: hexTom(190, -0.55),
    tommid: hexTom(130, 0),
    tomlo: hexTom(86, 0.55),
    crash: {
      level: -2.5,
      pan: -0.15,
      drive: 1.6,
      layers: [
        {
          source: 'noise',
          level: 1.0,
          decay: 0.5,
          above: 1800,
          below: 9000,
        },
        {
          source: 'noise',
          level: 0.75,
          decay: 0.56,
          above: 4200,
          below: 11200,
        },
        {
          source: 'noise',
          level: 0.68,
          decay: 0.055,
          above: 2400,
          below: 10000,
        },
        {
          source: { metal: 780 },
          level: 0.16,
          decay: 0.055,
          above: 3800,
          below: 9800,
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
          below: 10500,
        },
        {
          source: { metal: 720 },
          level: 0.38,
          decay: 0.13,
          above: 3500,
          below: 9800,
        },
        {
          source: { sine: [3500, 3050], fall: 0.006 },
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
        { source: 'noise', level: 1, decay: 0.028, above: 3600, below: 10500 },
      ],
    },
    tamb: {
      level: -2.5,
      pan: 0.4,
      drive: 1.8,
      layers: [
        {
          source: { metal: 2000 },
          level: 1,
          decay: 0.048,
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
          source: { metal: 640 },
          level: 1,
          decay: 0.075,
          above: 580,
          below: 1850,
        },
      ],
    },
  },
}
