import type { Drum, DrumProfile } from './types.js'

/** A tom in a big room whose sound is cut off. */
const tom = (hz: number, pan: number): Drum => ({
  level: -0.5,
  pan,
  drive: 1.5,
  layers: [
    { source: { sine: [hz * 1.9, hz], fall: 0.05 }, level: 1, decay: 0.16 },
    {
      source: 'noise',
      level: 0.35,
      decay: 0.3,
      gate: 0.24,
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
    { source: { metal: 540 }, level: 1, decay, above: 4500, below: 11500 },
    { source: 'noise', level: 0.5, decay, above: 4800, below: 11000 },
    {
      source: { metal: 780 },
      level: 0.65,
      decay: 0.012,
      above: 2600,
      below: 8500,
    },
  ],
})

export const gated80s: DrumProfile = {
  kind: 'drums',
  description:
    'A round kick, and a snare and toms in a big room that is cut off',
  range: [36, 70],
  level: -4.5,
  drums: {
    kick: {
      level: 0,
      drive: 1.7,
      layers: [
        { source: { sine: [210, 47], fall: 0.028 }, level: 1, decay: 0.13 },
        { source: 'noise', level: 0.5, decay: 0.004, below: 3500 },
      ],
    },
    snare: {
      level: -0.5,
      drive: 1.35,
      layers: [
        { source: { sine: [265, 180], fall: 0.018 }, level: 0.9, decay: 0.07 },
        { source: { sine: [410, 330], fall: 0.018 }, level: 0.42, decay: 0.05 },
        { source: 'noise', level: 0.9, decay: 0.055, above: 1000 },
        // Early reflection room burst (12ms pre-delay, gated cleanly at 0.22s)
        {
          source: 'noise',
          level: 0.7,
          decay: 0.45,
          wait: 0.012,
          gate: 0.22,
          above: 950,
          below: 6400,
        },
        // Dense 80s gated plate wash (22ms pre-delay, razor-clean cutoff at 0.24s)
        {
          source: 'noise',
          level: 0.55,
          decay: 0.65,
          wait: 0.022,
          gate: 0.24,
          above: 1500,
          below: 5200,
        },
      ],
    },
    clap: {
      level: -1.5,
      drive: 2.0,
      layers: [0, 0.011, 0.022, 0.03].map((wait) => ({
        source: 'noise',
        level: 1,
        decay: wait === 0.03 ? 0.06 : 0.004,
        wait,
        above: 900,
        below: 1900,
      })),
    },
    rim: {
      level: -2.5,
      pan: -0.2,
      layers: [
        { source: { sine: [900, 820], fall: 0.01 }, level: 1, decay: 0.012 },
        { source: 'noise', level: 0.3, decay: 0.012, above: 500 },
      ],
    },
    hat: hat(0.042, -2.5, 0.18),
    open: hat(0.19, -2.0, 0.22),
    tomhi: tom(165, -0.55),
    tommid: tom(120, 0),
    tomlo: tom(85, 0.55),
    crash: {
      level: -2.5,
      pan: -0.15,
      drive: 1.6,
      layers: [
        {
          source: 'noise',
          level: 1.0,
          decay: 0.52,
          above: 1700,
          below: 8800,
        },
        {
          source: 'noise',
          level: 0.75,
          decay: 0.58,
          above: 4200,
          below: 11200,
        },
        {
          source: 'noise',
          level: 0.7,
          decay: 0.055,
          above: 2400,
          below: 10000,
        },
        {
          source: { metal: 760 },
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
          decay: 0.3,
          above: 3400,
          below: 10500,
        },
        {
          source: { metal: 620 },
          level: 0.38,
          decay: 0.14,
          above: 3400,
          below: 9600,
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
        { source: 'noise', level: 1, decay: 0.032, above: 3600, below: 10500 },
      ],
    },
    tamb: {
      level: -2.5,
      pan: 0.4,
      drive: 1.8,
      layers: [
        {
          source: { metal: 1900 },
          level: 1,
          decay: 0.05,
          above: 3800,
          below: 10500,
        },
        {
          source: 'noise',
          level: 0.3,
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
          source: { metal: 560 },
          level: 1,
          decay: 0.07,
          above: 500,
          below: 1600,
        },
      ],
    },
  },
}
