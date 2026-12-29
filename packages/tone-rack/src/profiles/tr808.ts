import type { Drum, DrumProfile } from './types.js'

/** Classic pure sine TR-808 tom with warm mellow ring. */
const tom = (hz: number, pan: number): Drum => ({
  level: -1.0,
  pan,
  drive: 1.0,
  layers: [
    { source: { sine: [hz * 1.45, hz], fall: 0.045 }, level: 1, decay: 0.24 },
  ],
})

const hat = (decay: number, level: number, pan: number): Drum => ({
  level,
  pan,
  drive: 2.0,
  layers: [
    { source: { metal: 620 }, level: 1, decay, above: 4600, below: 11500 },
    {
      source: { metal: 800 },
      level: 0.6,
      decay: 0.012,
      above: 2800,
      below: 8800,
    },
  ],
})

export const tr808: DrumProfile = {
  kind: 'drums',
  description:
    'Booming long-decay 808 sub kick, snappy short snare, metallic hats and cowbell',
  range: [36, 70],
  level: -3,
  drums: {
    kick: {
      level: 0,
      drive: 1.25,
      layers: [
        { source: { sine: [130, 36], fall: 0.048 }, level: 1, decay: 0.34 },
        { source: 'noise', level: 0.22, decay: 0.003, below: 1800 },
      ],
    },
    snare: {
      level: -1.0,
      drive: 1.15,
      layers: [
        { source: { sine: [220, 175], fall: 0.012 }, level: 0.85, decay: 0.06 },
        {
          source: { sine: [340, 290], fall: 0.014 },
          level: 0.4,
          decay: 0.045,
        },
        {
          source: 'noise',
          level: 0.95,
          decay: 0.075,
          above: 1500,
          below: 6800,
        },
      ],
    },
    clap: {
      level: -1.5,
      drive: 2.0,
      layers: [0, 0.01, 0.02, 0.031].map((wait) => ({
        source: 'noise',
        level: 1,
        decay: wait === 0.031 ? 0.09 : 0.004,
        wait,
        above: 850,
        below: 2100,
      })),
    },
    rim: {
      level: -2.5,
      pan: -0.2,
      layers: [
        { source: { sine: [1650, 1520], fall: 0.006 }, level: 1, decay: 0.01 },
      ],
    },
    hat: hat(0.04, -2.5, 0.18),
    open: hat(0.22, -2.0, 0.22),
    tomhi: tom(160, -0.55),
    tommid: tom(115, 0),
    tomlo: tom(80, 0.55),
    crash: {
      level: -2.5,
      pan: -0.15,
      drive: 2.0,
      layers: [
        {
          source: { metal: 360 },
          level: 0.65,
          decay: 0.58,
          above: 1800,
          below: 8500,
        },
        {
          source: 'noise',
          level: 0.5,
          decay: 0.45,
          above: 2400,
          below: 10200,
        },
        {
          source: 'noise',
          level: 0.5,
          decay: 0.11,
          above: 1600,
          below: 8200,
        },
      ],
    },
    ride: {
      level: -2.0,
      pan: -0.25,
      drive: 1.9,
      layers: [
        {
          source: { metal: 640 },
          level: 1,
          decay: 0.34,
          above: 2600,
          below: 9800,
        },
        {
          source: { sine: [3300, 2950], fall: 0.008 },
          level: 0.45,
          decay: 0.016,
        },
      ],
    },
    shaker: {
      level: -3.0,
      pan: -0.4,
      drive: 1.8,
      layers: [
        { source: 'noise', level: 1, decay: 0.026, above: 3600, below: 10500 },
      ],
    },
    tamb: {
      level: -2.5,
      pan: 0.4,
      drive: 1.8,
      layers: [
        {
          source: { metal: 1850 },
          level: 1,
          decay: 0.045,
          above: 3800,
          below: 10500,
        },
      ],
    },
    cowbell: {
      level: -2.0,
      pan: 0.3,
      layers: [
        {
          source: { metal: 540 },
          level: 1,
          decay: 0.11,
          above: 480,
          below: 1650,
        },
      ],
    },
  },
}
