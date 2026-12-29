import type { Library, Pattern, Progression } from '../types.js'

const DISCO_PATTERNS: readonly Pattern[] = [
  // --- Drums: crisp 4-on-the-floor kick, tight snare+clap on 2&4, iconic upbeat open hat ---
  {
    kind: 'pattern',
    name: 'disco-kit-classic',
    part: 'drums',
    note: 'Chic / RAM four-on-the-floor with upbeat open hi-hat chokes and clap-snare backbeat.',
    bars: [
      {
        kick: 'X...X...X...X...',
        snare: '....X.......X..o',
        clap: '....x.......x...',
        hat: 'x.o.x.o.x.o.x.o.',
        open: '..X...X...X...X.',
      },
      {
        kick: 'X...X...X...X.o.',
        snare: '....X..o....X...',
        clap: '....x.......x...',
        hat: 'x.o.x.o.x.o.x.o.',
        open: '..X...X...X...X.',
      },
    ],
  },
  {
    kind: 'pattern',
    name: 'disco-kit-french',
    part: 'drums',
    note: 'Discovery / French-touch tight punchy groove with shaker 16ths and crisp open hat.',
    bars: [
      {
        kick: 'X...X...X...X...',
        snare: '....X.......X...',
        clap: '....X.......X...',
        hat: 'x.x.x.x.x.x.x.x.',
        open: '..x...x...x...x.',
        shaker: 'o.x.o.x.o.x.o.x.',
      },
      {
        kick: 'X...X...X..oX...',
        snare: '....X.......X.o.',
        clap: '....X.......X...',
        hat: 'x.x.x.x.x.x.x.x.',
        open: '..x...x...x...X.',
        shaker: 'o.x.o.x.o.x.o.x.',
      },
    ],
  },
  {
    kind: 'pattern',
    name: 'disco-kit-parcels',
    part: 'drums',
    note: 'Syncopated live-band disco pocket with ghost snares and tambourine lift.',
    bars: [
      {
        kick: 'X...X...X...X...',
        snare: '....X..o.o..X...',
        hat: 'xoxoxoxoxoxoxoxo',
        open: '..x.......x.....',
        tambourine: '..o...o...o...o.',
      },
      {
        kick: 'X...X..oX...X...',
        snare: '....X....o..X..o',
        hat: 'xoxoxoxoxoxoxoxo',
        open: '..x...x.......x.',
        tambourine: '..o...o...o...x.',
      },
    ],
  },
  {
    kind: 'pattern',
    name: 'disco-kit-calm',
    part: 'drums',
    note: 'Restrained intro/breakdown disco pulse with rimshot and soft hat.',
    bars: [
      {
        kick: 'x...x...x...x...',
        rim: '....o.......o...',
        hat: 'o.x.o.x.o.x.o.x.',
        open: '..............o.',
      },
    ],
  },
  // --- Fills ---
  {
    kind: 'pattern',
    name: 'disco-fill-toms',
    part: 'fill',
    lands: 'crash',
    note: 'Tasteful descending disco tom turnaround.',
    bars: [
      {
        kick: 'X...X...X.......',
        snare: '....X.....x.x...',
        tom: '..........o.x.X.',
        open: '..x...x.........',
      },
    ],
  },
  {
    kind: 'pattern',
    name: 'disco-fill-snare',
    part: 'fill',
    lands: 'crash',
    note: 'Crisp clap-snare syncopated pickup into the chorus.',
    bars: [
      {
        kick: 'X...X...........',
        snare: '....X..o.x.xX.x.',
        clap: '....x.......X...',
        hat: 'x.x.x...........',
      },
    ],
  },
  // --- Bass: tight octave slap/funk grooves & Chic walking bounce ---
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
  // --- Chords: lush jazzy Rhodes/string stabs & sustained string pads ---
  {
    kind: 'pattern',
    name: 'disco-chords-rhodes',
    part: 'chords',
    note: 'Syncopated Rhodes comping stabs with warm breathing rests.',
    bars: [{ chord: 'X--...x-..o.x-..' }, { chord: 'x-..X--...x-..o.' }],
  },
  {
    kind: 'pattern',
    name: 'disco-chords-strings',
    part: 'chords',
    note: 'Lush sweeping disco string pad sustaining across the bar.',
    bars: [{ chord: 'x---------------' }, { chord: 'x-------o-------' }],
  },
  {
    kind: 'pattern',
    name: 'disco-chords-stab',
    part: 'chords',
    note: 'Punchy chorus Rhodes & string anticipations.',
    bars: [{ chord: 'X-..o.x-..X-..o.' }, { chord: 'x-..x-..X--...o.' }],
  },
  // --- Arp / Rhythm Guitar: Nile Rodgers syncopated skank & clav comping ---
  {
    kind: 'pattern',
    name: 'disco-skank-nile',
    part: 'arp',
    in: 'chord',
    note: 'Nile Rodgers syncopated 16th-note funk guitar skank with crisp mutes.',
    bars: [
      {
        notes: '..3.5..3..5.3.1.',
        loud: '..X.o.....X.o...',
      },
      {
        notes: '..5.3..1..3.5..3',
        loud: '..X.o.......X..o',
      },
    ],
  },
  {
    kind: 'pattern',
    name: 'disco-skank-clav',
    part: 'arp',
    in: 'chord',
    note: 'Hohner Clavinet syncopated 16th funk comping.',
    bars: [
      {
        notes: '1..3.5..1.3..5..',
        loud: 'X..o....o.X.....',
      },
      {
        notes: '1..5.3..5.3..1..',
        loud: 'X....o..X.o.....',
      },
    ],
  },
  {
    kind: 'pattern',
    name: 'disco-skank-intro',
    part: 'arp',
    in: 'chord',
    note: 'Sparse upbeat rhythm guitar shimmer for intros and breakdowns.',
    bars: [
      {
        notes: '..3.....5.....3.',
        loud: '..o...........o.',
      },
    ],
  },
  // --- Leads: soulful, syncopated French-touch / funk hooks ---
  {
    kind: 'pattern',
    name: 'disco-lead-velvet',
    part: 'lead',
    in: 'key',
    note: 'Soulful French-touch lead hook with syncopated phrasing rests.',
    bars: [
      { notes: '5---..3.5-8---..', loud: 'X.....o...X.....' },
      { notes: '7-5---..3-5---..', loud: '..X.....o.......' },
      { notes: '..5.6.8---..5.3.', loud: '..o...X.....o...' },
      { notes: '5---3-1---------', loud: 'X...o.X.........' },
    ],
  },
  {
    kind: 'pattern',
    name: 'disco-lead-strut',
    part: 'lead',
    in: 'key',
    note: 'Chic-inspired joyful octave call-and-response funk hook.',
    bars: [
      { notes: '1-..3.5-..8---..', loud: 'X...o.....X.....' },
      { notes: '..6.5.3-..5---..', loud: '..o...o...X.....' },
      { notes: '8-..7.5-..6-5.3.', loud: 'X...o.......o...' },
      { notes: '5---..3.1-------', loud: 'X.....o.X.......' },
    ],
  },
]

const DISCO_PROGRESSIONS: readonly Progression[] = [
  {
    kind: 'progression',
    name: 'disco-dorian-chic',
    mode: 'dorian',
    role: 'period',
    note: 'Chic / Daft Punk Dorian vamp with soulful IV7 lift.',
    harmony: [
      ['i7'],
      ['IV7'],
      ['VII'],
      ['IV7'],
      ['i7'],
      ['IV7'],
      ['v7'],
      ['IV7'],
    ],
  },
  {
    kind: 'progression',
    name: 'disco-dorian-groove',
    mode: 'dorian',
    role: 'standard',
    note: 'Tight 4-bar Dorian funk loop.',
    harmony: [['i7'], ['IV7'], ['VII'], ['IV7']],
  },
  {
    kind: 'progression',
    name: 'disco-major-lush',
    mode: 'major',
    role: 'period',
    note: 'Lush French-house ii7 - V7 - Imaj7 - vi7 turnaround.',
    harmony: [
      ['ii7'],
      ['V7'],
      ['Imaj7'],
      ['vi7'],
      ['IVmaj7'],
      ['iii7'],
      ['ii7'],
      ['V7'],
    ],
  },
  {
    kind: 'progression',
    name: 'disco-major-cascade',
    mode: 'major',
    role: 'standard',
    note: 'Descending jazzy major7th cascade.',
    harmony: [['IVmaj7'], ['iii7'], ['ii7'], ['Imaj7']],
  },
  {
    kind: 'progression',
    name: 'disco-minor-nocturne',
    mode: 'minor',
    role: 'period',
    note: 'Nocturnal minor disco climb resolving through V7.',
    harmony: [['i7'], ['VII'], ['VI'], ['V7'], ['i7'], ['iv7'], ['VI'], ['V7']],
  },
  {
    kind: 'progression',
    name: 'disco-minor-vamp',
    mode: 'minor',
    role: 'slow',
    note: 'Spacious 2-bar-per-chord minor disco intro vamp.',
    harmony: [['i7'], ['i7'], ['iv7'], ['VII']],
  },
]

export const discoLibrary: Library = {
  patterns: Object.fromEntries(DISCO_PATTERNS.map((p) => [p.name, p])),
  progressions: Object.fromEntries(DISCO_PROGRESSIONS.map((p) => [p.name, p])),
}
