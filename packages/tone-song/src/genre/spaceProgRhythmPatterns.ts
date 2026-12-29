import type { Pattern } from '../types.js'

/** 80s Pink Floyd / Space-Prog drum grooves, fills, and Roger Waters / Guy Pratt basslines. */
export const SPACE_PROG_RHYTHM_PATTERNS: readonly Pattern[] = [
  // --- Drums: spacious Nick Mason half-time, 6/8 compound sway, slow-burn 4/4, tom intros ---
  {
    kind: 'pattern',
    name: 'prog-drums-mason',
    part: 'drums',
    note: 'Spacious Nick Mason half-time pocket with deep ringing snare and ride shimmer.',
    bars: [
      {
        kick: 'X.........o.....',
        snare: '........X.......',
        ride: 'x...o...x...o...',
      },
      {
        kick: 'X.....o...o.....',
        snare: '........X......o',
        ride: 'x...o...x...o...',
      },
    ],
  },
  {
    kind: 'pattern',
    name: 'prog-drums-time',
    part: 'drums',
    note: 'Slow-rock 2 & 4 pocket with open breathing ride and warm tom accents.',
    bars: [
      {
        kick: 'X.........x.....',
        snare: '....X.......X...',
        hat: 'x...o...x...o...',
        ride: '................',
        tomlo: '..............o.',
      },
      {
        kick: 'X.....o...x.....',
        snare: '....X.......X...',
        hat: '................',
        ride: 'x...o...x...o...',
        tomlo: '................',
      },
    ],
  },
  {
    kind: 'pattern',
    name: 'prog-drums-waltz',
    part: 'drums',
    note: 'Atmospheric 6/8 compound-sway ballad groove with rolling dotted-pulse ride and tom lift.',
    bars: [
      {
        kick: 'X.....o.........',
        snare: '.........X......',
        ride: 'x..o..x..o..x..o',
        tommid: '................',
        tomlo: '............o...',
      },
      {
        kick: 'X.....o.....o...',
        snare: '.........X......',
        ride: 'x..o..x..o..x..o',
        tommid: '..............o.',
        tomlo: '................',
      },
    ],
  },
  {
    kind: 'pattern',
    name: 'prog-drums-stadium',
    part: 'drums',
    note: 'Slow-burn 4/4 stadium rock groove with huge cavernous snare and wide ride shimmer.',
    bars: [
      {
        kick: 'X.........X.....',
        snare: '....X.......X...',
        ride: 'X...o...x...o...',
        crash: 'x...............',
        tommid: '................',
      },
      {
        kick: 'X.....o...X...o.',
        snare: '....X.......X...',
        ride: 'x...o...x...o...',
        crash: '................',
        tommid: '..............o.',
      },
    ],
  },
  {
    kind: 'pattern',
    name: 'prog-drums-tom-intro',
    part: 'drums',
    note: 'Sparse tom-heavy atmospheric intro with deep floor-tom resonance and distant ride.',
    bars: [
      {
        kick: 'X...............',
        rim: '................',
        tommid: '..............o.',
        tomlo: '....o.....x.....',
        ride: 'o.......o.......',
      },
      {
        kick: 'X.........o.....',
        rim: '........o.......',
        tommid: '................',
        tomlo: '....o.......x...',
        ride: 'o.......o...o...',
      },
    ],
  },
  {
    kind: 'pattern',
    name: 'prog-drums-calm',
    part: 'drums',
    note: 'Gentle atmospheric ride & rimshot pulse for verses and bridges.',
    bars: [
      {
        kick: 'x...............',
        rim: '........o.......',
        ride: 'o.......o.......',
      },
      {
        kick: 'x.........o.....',
        rim: '........o.......',
        ride: 'o...o...o.......',
      },
    ],
  },
  {
    kind: 'pattern',
    name: 'prog-drums-eclipse',
    part: 'drums',
    note: 'Minimalist Dark Side double-kick heartbeat pulse with soft rimshot and distant ride.',
    bars: [
      {
        kick: 'X.o.............',
        rim: '........o.......',
        ride: 'o.......o.......',
      },
      {
        kick: 'X.o.....o.......',
        rim: '............o...',
        ride: 'o.......o.......',
      },
    ],
  },
  // --- Fills: gentle atmospheric tom swells ---
  {
    kind: 'pattern',
    name: 'prog-fill-swell',
    part: 'fill',
    lands: 'ride',
    note: 'Measured Pink Floyd descending tom swell into the next phrase.',
    bars: [
      {
        kick: 'X...............',
        snare: '........x.......',
        tomhi: '..........o.....',
        tommid: '............x...',
        tomlo: '..............X.',
        ride: 'x...o...........',
      },
    ],
  },
  {
    kind: 'pattern',
    name: 'prog-fill-mason-toms',
    part: 'fill',
    lands: 'crash',
    note: 'Slow dramatic Nick Mason descending tom cascade landing on a wide crash.',
    bars: [
      {
        kick: 'X.......o.......',
        snare: '....x...........',
        tomhi: '........x.o.....',
        tommid: '............x...',
        tomlo: '..............X.',
        ride: 'x...............',
      },
    ],
  },
  // --- Bass: deep melodic Roger Waters sustain, 6/8 heartbeat & soaring counter-melodies ---
  {
    kind: 'pattern',
    name: 'prog-bass-waters',
    part: 'bass',
    in: 'chord',
    note: 'Deep sustained root-fifth-octave Roger Waters pedal bass.',
    bars: [
      { notes: '1---------..5---', loud: 'X...........o...' },
      { notes: '1-------5---3---', loud: 'X.......o...o...' },
    ],
  },
  {
    kind: 'pattern',
    name: 'prog-bass-walk',
    part: 'bass',
    in: 'key',
    note: 'Slow melodic walking counter-melody beneath soaring pads.',
    bars: [
      { notes: '1-------..3-5---', loud: 'X.........o.....' },
      { notes: '5-------4---3---', loud: '........o...o...' },
    ],
  },
  {
    kind: 'pattern',
    name: 'prog-bass-drone-turn',
    part: 'bass',
    in: 'chord',
    note: 'Cavernous pedal-point drone across bar one with lyrical melodic turnaround in bar two.',
    bars: [
      { notes: '1---------------', loud: 'X...............' },
      { notes: '1-----..5-4-3-1-', loud: 'o.......o...o...' },
    ],
  },
  {
    kind: 'pattern',
    name: 'prog-bass-heartbeat',
    part: 'bass',
    in: 'chord',
    note: 'Slow 6/8 compound heartbeat pulse rolling between root and fifth with warm slide.',
    bars: [
      { notes: '1-----5-----1---', loud: 'X.....o.....o...' },
      { notes: '1-----3~5---3---', loud: 'X.....o.....o...' },
    ],
  },
  {
    kind: 'pattern',
    name: 'prog-bass-counter',
    part: 'bass',
    in: 'key',
    note: 'Soaring Roger Waters / Guy Pratt melodic counter-melody moving under wide organ swells.',
    bars: [
      { notes: '1-----3-5-------', loud: 'X.....o.X.......' },
      { notes: '6---5---3---1---', loud: 'X...o...o...o...' },
    ],
  },
  {
    kind: 'pattern',
    name: 'prog-bass-division',
    part: 'bass',
    in: 'chord',
    note: 'Division Bell slow-rock bass anchor with half-note weight and tasteful approach pickup.',
    bars: [
      { notes: '1-------5-----3.', loud: 'X.......o.....o.' },
      { notes: '1-------5---7-5-', loud: 'X.......o...o...' },
    ],
  },
  {
    kind: 'pattern',
    name: 'prog-bass-pedal',
    part: 'bass',
    in: 'chord',
    note: 'Wide, cavernous whole-bar pedal bass for intros and outros.',
    bars: [{ notes: '1---------------', loud: 'o...............' }],
  },
]
