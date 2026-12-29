import type { Drum, DrumProfile } from './types.js'

/** Heavily driven industrial tom with metallic clang and tight gate. */
const forgeTom = (hz: number, pan: number): Drum => ({
  level: -0.5,
  pan,
  drive: 2.9,
  layers: [
    { source: { sine: [hz * 2.2, hz], fall: 0.042 }, level: 1, decay: 0.16 },
    {
      source: { metal: hz * 3.1 },
      level: 0.32,
      decay: 0.06,
      above: hz * 4,
    },
    {
      source: 'noise',
      level: 0.42,
      decay: 0.25,
      gate: 0.16,
      above: hz * 3,
      below: hz * 9,
    },
  ],
})

const hat = (decay: number, level: number, pan: number): Drum => ({
  level,
  pan,
  drive: 2.1,
  layers: [
    { source: { metal: 680 }, level: 1, decay, above: 4600, below: 11500 },
    { source: 'noise', level: 0.68, decay, above: 5000, below: 11500 },
    {
      source: { metal: 840 },
      level: 0.65,
      decay: 0.012,
      above: 2800,
      below: 8800,
    },
  ],
})

export const industrialForge: DrumProfile = {
  kind: 'drums',
  description:
    'Heavily driven darksynth kick, metallic clang snare and razor-tight gates',
  range: [36, 70],
  level: -4,
  drums: {
    kick: {
      level: 0,
      drive: 3.2,
      layers: [
        { source: { sine: [240, 42], fall: 0.03 }, level: 1, decay: 0.14 },
        { source: 'noise', level: 0.72, decay: 0.005, below: 4500 },
      ],
    },
    snare: {
      level: -0.5,
      drive: 2.4,
      layers: [
        { source: { sine: [255, 160], fall: 0.016 }, level: 0.85, decay: 0.05 },
        { source: { metal: 520 }, level: 0.42, decay: 0.05, above: 1200 },
        {
          source: 'noise',
          level: 1.0,
          decay: 0.09,
          gate: 0.14,
          above: 1100,
          below: 7200,
        },
      ],
    },
    clap: {
      level: -1.5,
      drive: 2.1,
      layers: [0, 0.008, 0.016, 0.024].map((wait) => ({
        source: 'noise',
        level: 1,
        decay: wait === 0.024 ? 0.065 : 0.004,
        wait,
        above: 1100,
        below: 2900,
      })),
    },
    rim: {
      level: -2.5,
      pan: -0.22,
      drive: 1.6,
      layers: [
        { source: { metal: 1120 }, level: 1, decay: 0.015, above: 900 },
        { source: 'noise', level: 0.38, decay: 0.01, above: 1000 },
      ],
    },
    hat: hat(0.038, -2.5, 0.18),
    open: hat(0.17, -2.0, 0.22),
    tomhi: forgeTom(148, -0.55),
    tommid: forgeTom(102, 0),
    tomlo: forgeTom(68, 0.55),
    crash: {
      level: -2.5,
      pan: -0.15,
      drive: 2.0,
      layers: [
        {
          source: { metal: 390 },
          level: 0.6,
          decay: 0.58,
          above: 1800,
          below: 8600,
        },
        {
          source: 'noise',
          level: 0.7,
          decay: 0.52,
          above: 2500,
          below: 10500,
        },
        {
          source: 'noise',
          level: 0.55,
          decay: 0.11,
          above: 1700,
          below: 8600,
        },
      ],
    },
    ride: {
      level: -2.0,
      pan: -0.25,
      drive: 2.0,
      layers: [
        {
          source: { metal: 740 },
          level: 1,
          decay: 0.28,
          above: 2800,
          below: 10000,
        },
        {
          source: 'noise',
          level: 0.25,
          decay: 0.04,
          above: 3200,
          below: 10000,
        },
        {
          source: { sine: [3600, 3100], fall: 0.008 },
          level: 0.45,
          decay: 0.016,
        },
      ],
    },
    shaker: {
      level: -3.0,
      pan: -0.4,
      drive: 1.9,
      layers: [
        { source: 'noise', level: 1, decay: 0.026, above: 3800, below: 10500 },
      ],
    },
    tamb: {
      level: -2.5,
      pan: 0.4,
      drive: 1.9,
      layers: [
        {
          source: { metal: 2250 },
          level: 1,
          decay: 0.04,
          above: 4000,
          below: 10500,
        },
        {
          source: 'noise',
          level: 0.32,
          decay: 0.038,
          above: 4000,
          below: 10500,
        },
      ],
    },
    cowbell: {
      level: -2.5,
      pan: 0.3,
      drive: 1.6,
      layers: [
        {
          source: { metal: 620 },
          level: 1,
          decay: 0.075,
          above: 560,
          below: 1950,
        },
      ],
    },
  },
}
