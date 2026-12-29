import type { Pattern } from '../types.js'

/** French Disco / Nu-Disco chord voicings, Nile Rodgers skanks, clavinet comping, and hooks. */
export const DISCO_HARMONIC_PATTERNS: readonly Pattern[] = [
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
  {
    kind: 'pattern',
    name: 'disco-chords-lush-comp',
    part: 'chords',
    note: 'Lush 9th-chord Rhodes comping with warm syncopated anticipations and breathing space.',
    bars: [{ chord: 'X---..x---...x--' }, { chord: '..o.X---..x-....' }],
  },
  {
    kind: 'pattern',
    name: 'disco-chords-string-swell',
    part: 'chords',
    note: 'Sweeping disco-string swells lifting across the second half of each bar.',
    bars: [{ chord: 'o-------x-------' }, { chord: 'x-----------o---' }],
  },
  {
    kind: 'pattern',
    name: 'disco-chords-french-stab',
    part: 'chords',
    note: 'Syncopated French-house filtered chord stabs leaving crisp pocket rests.',
    bars: [{ chord: 'X..o..x-....X...' }, { chord: '..x-..o...X-..o.' }],
  },
  {
    kind: 'pattern',
    name: 'disco-chords-velvet-pad',
    part: 'chords',
    note: 'Warm floating intro and breakdown Rhodes bed with gentle bar-two lift.',
    bars: [{ chord: 'o---------------' }, { chord: 'o---------x-----' }],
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
    name: 'disco-skank-freak',
    part: 'arp',
    in: 'chord',
    note: 'Nile Rodgers chicken-scratch 16th-note upper-triad skank with tight funk mutes.',
    bars: [
      {
        notes: '3.5..3.5..7.5.3.',
        loud: 'X.o..o.X..X.o.o.',
      },
      {
        notes: '..3.5.7..5..3.5.',
        loud: '..o.X.o..X..o.o.',
      },
    ],
  },
  {
    kind: 'pattern',
    name: 'disco-skank-clav-sync',
    part: 'arp',
    in: 'chord',
    note: 'Hohner Clavinet funky counter-rhythm answering the bassline with snappy offbeat pops.',
    bars: [
      {
        notes: '..1.3..5.6..5.3.',
        loud: '..X.o..o.X..o...',
      },
      {
        notes: '1..3..5.3..1.5..',
        loud: 'X..o..X.o..o.X..',
      },
    ],
  },
  {
    kind: 'pattern',
    name: 'disco-skank-terje-arp',
    part: 'arp',
    in: 'chord',
    note: 'Cosmic nu-disco sparkling arpeggio with buoyant chord-tone lift and open gaps.',
    bars: [
      {
        notes: '1.3.5.7...5.3.5.',
        loud: 'X.o.o.X...o.o.o.',
      },
      {
        notes: '3.5.7.5...3.1.5.',
        loud: 'X.o.X.o...o.o.o.',
      },
    ],
  },
  {
    kind: 'pattern',
    name: 'disco-skank-parcels-chop',
    part: 'arp',
    in: 'chord',
    note: 'Parcels clean Stratocaster upbeat chord chops with airy groove spacing.',
    bars: [
      {
        notes: '..3...5...7...5.',
        loud: '..X...o...X...o.',
      },
      {
        notes: '..5...3...5..3..',
        loud: '..X...o...X..o..',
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
  {
    kind: 'pattern',
    name: 'disco-lead-brass-call',
    part: 'lead',
    in: 'key',
    note: 'Punchy disco-brass call-and-response hook with crisp stabs and soulful answers.',
    bars: [
      { notes: '5.5-..8-........', loud: 'X.o...X.........' },
      { notes: '....7.6.5---3-..', loud: '....o...X...o...' },
      { notes: '3.5-..6-........', loud: 'X.o...X.........' },
      { notes: '....5.3.1-------', loud: '....o...X.......' },
    ],
  },
  {
    kind: 'pattern',
    name: 'disco-lead-organ-glide',
    part: 'lead',
    in: 'key',
    note: 'Soulful disco-organ soaring hook with warm sustained holds and syncopated pickups.',
    bars: [
      { notes: '..3.5-------6-..', loud: '..o.X.......o...' },
      { notes: '8-------7-5---..', loud: 'X.......o.......' },
      { notes: '....5.6.5---3-..', loud: '....o...X...o...' },
      { notes: '2~3-1-----------', loud: 'o...X...........' },
    ],
  },
  {
    kind: 'pattern',
    name: 'disco-lead-french-hook',
    part: 'lead',
    in: 'key',
    note: 'Daft Punk / Stardust catchy pentatonic synth-brass hook with rhythmic motif.',
    bars: [
      { notes: '8-..5.6-..5-3...', loud: 'X...o.X...o.o...' },
      { notes: '....3.5-..6---..', loud: '....o.X...X.....' },
      { notes: '8-..7.5-..3.5...', loud: 'X...o.X...o.o...' },
      { notes: '....6.5-1-------', loud: '....o.o.X.......' },
    ],
  },
  {
    kind: 'pattern',
    name: 'disco-lead-parcels-melody',
    part: 'lead',
    in: 'key',
    note: 'Sunlit Parcels melodic lead with breezy syncopations and airy phrasing rests.',
    bars: [
      { notes: '3---..5.6---5-..', loud: 'X.....o.X...o...' },
      { notes: '3-..2.1-........', loud: 'X...o.o.........' },
      { notes: '..5.6.8---6-5-..', loud: '..o...X...o.o...' },
      { notes: '3---..2.1-------', loud: 'X.....o.X.......' },
    ],
  },
]
