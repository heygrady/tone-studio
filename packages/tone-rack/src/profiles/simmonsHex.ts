import type { Drum, DrumProfile } from './types.js'

/** Iconic Simmons SDS-V electronic hex tom with steep dramatic pitch sweep. */
const hexTom = (hz: number, pan: number): Drum => ({
  level: -3.5,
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
    { source: { metal: 660 }, level: 1, decay, above: 7400 },
    { source: 'noise', level: 0.45, decay, above: 7800 },
  ],
})

export const simmonsHex: DrumProfile = {
  kind: 'drums',
  description:
    'Iconic pitched-sweep electronic hex toms and resonant synth snare',
  range: [36, 70],
  level: -4.5,
  drums: {
    kick: {
      level: -2,
      drive: 1.85,
      layers: [
        { source: { sine: [280, 48], fall: 0.032 }, level: 1, decay: 0.14 },
        { source: 'noise', level: 0.48, decay: 0.005, below: 3600 },
      ],
    },
    snare: {
      level: -1,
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
      level: -2,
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
      level: -11,
      pan: -0.2,
      layers: [
        { source: { sine: [1300, 900], fall: 0.012 }, level: 1, decay: 0.014 },
      ],
    },
    hat: hat(0.018, -3, 0.18),
    open: hat(0.14, -5.5, 0.22),
    tomhi: hexTom(190, -0.55),
    tommid: hexTom(130, 0),
    tomlo: hexTom(86, 0.55),
    crash: {
      level: -5,
      pan: -0.15,
      drive: 2.0,
      layers: [
        { source: { metal: 510 }, level: 0.5, decay: 0.62, above: 4300 },
        { source: 'noise', level: 0.6, decay: 0.55, above: 4400 },
      ],
    },
    ride: {
      level: -6,
      pan: -0.25,
      drive: 1.9,
      layers: [{ source: { metal: 720 }, level: 1, decay: 0.3, above: 4600 }],
    },
    shaker: {
      level: -10.5,
      pan: -0.4,
      drive: 1.8,
      layers: [{ source: 'noise', level: 1, decay: 0.026, above: 6500 }],
    },
    tamb: {
      level: -8.5,
      pan: 0.4,
      drive: 1.8,
      layers: [
        { source: { metal: 2000 }, level: 1, decay: 0.048, above: 6400 },
      ],
    },
    cowbell: {
      level: -15,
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
