import type { Pattern } from '../types.js'

/** French Disco / Nu-Disco octave slap, filtered 16th-drive, and walking basslines. */
export const DISCO_BASS_PATTERNS: readonly Pattern[] = [
  {
    kind: 'pattern',
    name: 'disco-bass-octave',
    part: 'bass',
    in: 'chord',
    note: 'Bernard Edwards octave bounce with crisp 16th-note pickup.',
    bars: [
      {
        notes: '1.1.1-..1.5.1.3.',
        octave: '..^.......^.....',
        loud: 'X.o.X...o...X.o.',
      },
      {
        notes: '1.1.1-..5.3.1.5.',
        octave: '..^.............',
        loud: 'X.o.X.....o.X...',
      },
    ],
  },
  {
    kind: 'pattern',
    name: 'disco-bass-chic',
    part: 'bass',
    in: 'key',
    note: 'Syncopated walking funk-disco bassline with pocket rests.',
    bars: [
      {
        notes: '1-..1.3.4.5-..3.',
        loud: 'X...o...o.X...o.',
      },
      {
        notes: '1-..5.4.3.1.5.7.',
        loud: 'X.....o...X.o...',
      },
    ],
  },
  {
    kind: 'pattern',
    name: 'disco-bass-french',
    part: 'bass',
    in: 'chord',
    note: 'Punchy French-house syncopated slap bass groove.',
    bars: [
      {
        notes: '1-.1..1.5-.3..1.',
        octave: '......^.........',
        loud: 'X..o..X....o....',
      },
      {
        notes: '1-.1..5.3-.1.5..',
        octave: '......^.........',
        loud: 'X..o..X....o....',
      },
    ],
  },
  {
    kind: 'pattern',
    name: 'disco-bass-slap-edwards',
    part: 'bass',
    in: 'chord',
    note: 'Bernard Edwards octave-slap syncopation with popped upper-octave accents and dead rests.',
    bars: [
      {
        notes: '1..1.1..1.5..7.1',
        octave: '...^....^......^',
        loud: 'X..X.o..X.o..o.X',
      },
      {
        notes: '1..1..5.3.1..5.3',
        octave: '...^............',
        loud: 'X..X..o.o.X..o..',
      },
    ],
  },
  {
    kind: 'pattern',
    name: 'disco-bass-daft-drive',
    part: 'bass',
    in: 'chord',
    note: 'Daft Punk filtered 16th-drive pumping octave and fifth groove.',
    bars: [
      {
        notes: '1.1.1.1.5.1.1.3.',
        octave: '..^...^...^.....',
        loud: 'X.o.X.o.X.o.X.o.',
      },
      {
        notes: '1.1.1.5.1.5.3.1.',
        octave: '..^.....^.......',
        loud: 'X.o.X.o.X.o.X.o.',
      },
    ],
  },
  {
    kind: 'pattern',
    name: 'disco-bass-parcels-walk',
    part: 'bass',
    in: 'key',
    note: 'Parcels melodic walking-disco bassline with warm scalar turns and pocket space.',
    bars: [
      {
        notes: '1-..3.4.5-..6.5.',
        loud: 'X...o...X...o...',
      },
      {
        notes: '3-..5.6.7-..5.3.',
        loud: 'X...o...X...o...',
      },
    ],
  },
  {
    kind: 'pattern',
    name: 'disco-bass-terje-bounce',
    part: 'bass',
    in: 'chord',
    note: 'Todd Terje syncopated disco-synth bass bounce with octave slide.',
    bars: [
      {
        notes: '1~1..5..1.3..5..',
        octave: '..^.............',
        loud: 'X.X..o..X.o..o..',
      },
      {
        notes: '1~1..3..5.7..5..',
        octave: '..^.............',
        loud: 'X.X..o..X.o..o..',
      },
    ],
  },
  {
    kind: 'pattern',
    name: 'disco-bass-intro',
    part: 'bass',
    in: 'chord',
    note: 'Warm pulsing root-fifth intro bassline.',
    bars: [
      {
        notes: '1-......5-....1.',
        loud: 'X.......o.....o.',
      },
    ],
  },
]
