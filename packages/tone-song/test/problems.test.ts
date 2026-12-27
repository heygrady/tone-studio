import { Rng } from '@heygrady/tone-math'
import { describe, expect, it } from 'vite-plus/test'
import { formatProblems, readItems, writeItems } from '../src/index.js'
import { outrun, sampleSheet } from './fixtures/song.js'

const DRUMS = `pattern: groove-1
part: drums

bar 1   1e+a 2e+a 3e+a 4e+a
kick    x... x... x... x...
snare   .... X... .... X...

bar 2   1e+a 2e+a 3e+a 4e+a
kick    x... x... x... x...
snare   .... X... .... X..o`

const BASS = `pattern: low-1
part: bass
in: chord

bar 1   1e+a 2e+a 3e+a 4e+a
notes   1.11 1.11 1.11 1--~
loud    X... X... X... X...`

const PROGRESSION = `progression: turn-1
mode: minor
harmony: i | VI | III | VII`

const SHEET = `sheet: song-1
style: outrun
key: A minor
tempo: 100
seed: 1
phrase: 8
loop: verse

section: verse
bars: 8
harmony: i | VI | III | VII
drums: drive-1
bass: roll-1
moods: energy 0.5, density 0.8, tension 0.3, brightness 0.5, space 0.5, variation 0.3`

/** Change a text, and give its problems as `line: wrong → right`. */
function problemsOf(
  text: string,
  [from, to]: [string | RegExp, string]
): string[] {
  const changed = text.replace(from, to)
  expect(changed).not.toBe(text)
  return readItems(changed, outrun).problems.map(
    ({ line, wrong, right }) => `${line}: ${wrong} → ${right}`
  )
}

it('finds nothing wrong with what is right', () => {
  for (const text of [DRUMS, BASS, PROGRESSION, SHEET]) {
    expect(readItems(text, outrun).problems).toEqual([])
  }
})

describe('a mistake in a pattern', () => {
  const cases: [string, string, [string | RegExp, string], string[]][] = [
    [
      'a beat with too many signs',
      DRUMS,
      ['X..o', 'X...o'],
      [
        '10: beat 4 of `snare` has 5 signs, and a beat has 4 → one sign for each of 4 e + a',
      ],
    ],
    [
      'a beat with too few signs',
      DRUMS,
      ['.... X..o', '... X..o'],
      [
        '10: beat 3 of `snare` has 3 signs, and a beat has 4 → one sign for each of 3 e + a',
      ],
    ],
    [
      'a missing beat',
      DRUMS,
      ['.... X..o', 'X..o'],
      [
        '10: `snare` has 3 beats, and a bar has 4 → add 1, `....` for a silent one',
      ],
    ],
    [
      'two bars in a row',
      DRUMS,
      ['.... X... .... X..o', '.... X... .... X... .... X... .... X...'],
      [
        '10: `snare` has 8 beats, and a bar has 4 → take out the last ones, or put them into the next bar',
      ],
    ],
    [
      'no groups, and a step too few',
      DRUMS,
      ['.... X... .... X..o', '....X.......X.o'],
      [
        '10: `snare` has 15 signs, and a bar has 16. In fours it is `.... X... .... X.o` → write it like that, with 4 signs in each of the 4 groups',
      ],
    ],
    [
      'a bar line',
      DRUMS,
      ['.... X..o', '.... X..o |'],
      [
        '10: `snare` has a bar line → a row is one bar and has no bar lines. The next bar goes below, under `bar 2`',
      ],
    ],
    [
      'another sign',
      DRUMS,
      ['X..o', 'X..0'],
      [
        '10: `0` is not a sign for `snare` → `x` hit, `X` loud, `o` soft, `-` goes on, `.` nothing',
      ],
    ],
    [
      'another name for a drum',
      DRUMS,
      [/snare/g, 'sd'],
      [
        '6: a pattern for drums has no row `sd` → `snare`',
        '10: a pattern for drums has no row `sd` → `snare`',
      ],
    ],
    [
      'a missing row',
      DRUMS,
      [/\nsnare {3}\.\.\.\. X\.\.\. \.\.\.\. X\.\.o/, ''],
      [
        '8: bar 2 has no row `snare` → `snare   .... .... .... ....` if it is silent there',
      ],
    ],
    [
      'a row that is there twice',
      DRUMS,
      [/\n\nbar 2.*\n/, '\n'],
      [
        '7: bar 1 has two rows `kick`, the first in line 5 → one row for each voice. A new bar starts with `bar 2   1e+a 2e+a 3e+a 4e+a`',
        '8: bar 1 has two rows `snare`, the first in line 6 → one row for each voice. A new bar starts with `bar 2   1e+a 2e+a 3e+a 4e+a`',
      ],
    ],
    [
      'a wrong bar number',
      DRUMS,
      ['bar 2', 'bar 3'],
      ['8: `bar 3` should be bar 2 → `bar 2   1e+a 2e+a 3e+a 4e+a`'],
    ],
    [
      'a wrong count',
      DRUMS,
      ['bar 2   1e+a', 'bar 2   1e&a'],
      [
        '8: the count over the steps is not right → `bar 2   1e+a 2e+a 3e+a 4e+a`',
      ],
    ],
    [
      'no line for the first bar',
      DRUMS,
      [/bar 1.*\n/, ''],
      [
        '4: `kick` comes before the first bar → put `bar 1   1e+a 2e+a 3e+a 4e+a` over it',
      ],
    ],
    [
      'a row with a colon',
      DRUMS,
      ['kick  ', 'kick:'],
      [
        '4: bar 1 has no row `kick` → `kick    .... .... .... ....` if it is silent there',
        '5: `kick:` has a colon, and a row has none → `kick    x... x... x... x...`',
      ],
    ],
    [
      'no part',
      DRUMS,
      ['part: drums\n', ''],
      [
        '1: `groove-1` does not say its part → a line `part: drums`, or another of drums, fill, bass, chords, arp, lead',
      ],
    ],
    [
      'no bars',
      DRUMS,
      [/\n\nbar 1[\s\S]*/, ''],
      [
        '1: `groove-1` has no bars → `bar 1   1e+a 2e+a 3e+a 4e+a`, and under it a row for each voice, such as `kick    x... x... x... x...`',
      ],
    ],
    [
      'a note that goes on from nothing',
      BASS,
      ['1.11 1.11', '--11 1.11'],
      [
        '6: `-` at 1 goes on with a note, but no note is on → start a note before it, or write `.` for nothing',
        '6: `~` at 4a slides into the next step, but no note starts there → write `~` right before a note, and `-` for a note that only goes on',
        '7: `loud` has `X` at 1, but no note starts there → a mark right under the note that it is for: the notes are `notes   --11 1.11 1.11 1--~`',
      ],
    ],
    [
      'a slide into nothing',
      BASS,
      ['1--~', '1~..'],
      [
        '6: `~` at 4e slides into the next step, but no note starts there → write `~` right before a note, and `-` for a note that only goes on',
      ],
    ],
    [
      'a mark without a note',
      BASS,
      ['X... X... X... X...', '.X.. X... X... X...'],
      [
        '7: `loud` has `X` at 1e, but no note starts there → a mark right under the note that it is for: the notes are `notes   1.11 1.11 1.11 1--~`',
      ],
    ],
    [
      'a note that no chord has',
      BASS,
      ['1.11', '1.01'],
      [
        '6: `0` is not a sign for `notes` → `1` to `9` a step of the chord or key, `-` goes on, `~` goes on and slides into the next note, `.` nothing',
      ],
    ],
    [
      'the name of the part as a row',
      BASS,
      ['notes', 'bass '],
      [
        '5: bar 1 has no row `notes` → `notes   .... .... .... ....` if it is silent there',
        '6: a pattern for bass has no row `bass` → `notes`',
      ],
    ],
    [
      'a remark',
      DRUMS,
      ['part: drums', 'part: drums\n# my groove'],
      ['3: a remark here gets lost → write it as `note: …`'],
    ],
    [
      'a code fence',
      DRUMS,
      ['pattern', '```text\npattern'],
      ['1: a code fence is not part of the text → take it out'],
    ],
    [
      'an unknown line',
      DRUMS,
      ['part: drums', 'part: drums\nbars: 2'],
      ['3: `bars` does not belong here → one of `part`, `in`, `lands`, `note`'],
    ],
  ]
  it.each(cases)('is explained: %s', (_, text, change, expected) => {
    expect(problemsOf(text, change)).toEqual(expected)
  })
})

describe('a mistake in the chords', () => {
  const cases: [string, [string, string], string[]][] = [
    [
      'a flat that a minor key has already',
      ['VI |', 'bVI |'],
      [
        '3: `bVI` would be E, because the minor scale has a low VI by itself → `VI`, which is F in A minor',
      ],
    ],
    [
      'the name of a chord',
      ['VI |', 'Dm7 |'],
      ['3: `Dm7` is not a numeral → `iv7`, which is Dm7 in A minor'],
    ],
    [
      'a sign for a diminished chord',
      ['VI |', 'ii° |'],
      ['3: `ii°` has the unknown ending `°` → `iidim`'],
    ],
    [
      'a diminished chord on the seventh step',
      ['VII', 'viidim'],
      [
        '3: `viidim` would be Gdim → `#viidim`, which is G#dim in A minor, or `VII`, which is G',
      ],
    ],
    [
      'three chords in a bar',
      ['VI |', 'VI iv v |'],
      [
        '3: bar 2 of the harmony has 3 chords, which are not equally long in 4 beats → 4 chords, one for each beat, such as `VI VI iv v`',
      ],
    ],
    [
      'an empty bar',
      ['VI |', '|'],
      [
        '3: bar 2 of the harmony is empty → write the chord again if it goes on',
      ],
    ],
    [
      'a second note',
      ['VII', 'VII/2'],
      [
        '3: `VII/2` names a second note after `/`, which a sheet cannot do → `VII`',
      ],
    ],
    [
      'capitals with a small ending',
      ['VII', 'VIIdim'],
      ['3: `VIIdim`: a chord with a major third has no `dim` → `viidim`'],
    ],
  ]
  it.each(cases)('is explained: %s', (_, change, expected) => {
    expect(problemsOf(PROGRESSION, change)).toEqual(expected)
  })
})

describe('a mistake in a sheet', () => {
  const cases: [string, [string, string], string[]][] = [
    [
      'a pattern that is not there',
      ['roll-1', 'rol-1'],
      [
        '13: there is no pattern `rol-1` → a pattern for bass: `roll-1`. The others are `octaves-1`, `glide-1`',
      ],
    ],
    [
      'a pattern for another part',
      ['roll-1', 'rise-1'],
      [
        '13: `rise-1` is a pattern for arp, not for bass → a pattern for bass: one of `roll-1`, `octaves-1`, `glide-1`',
      ],
    ],
    [
      'the chords in the line for the pattern',
      ['bass: roll-1', 'chords: i | VI'],
      [
        '13: `chords` is the pattern in which the chords are played → the chords themselves in `harmony: i | VI`',
      ],
    ],
    [
      'chords that do not come out even',
      [' | VII', ''],
      [
        '11: the harmony has 3 bars, and does not come out even in a section of 8 → 1, 2, 4, 8 bars of chords',
      ],
    ],
    [
      'a progression for another mode',
      ['i | VI | III | VII', 'dawn-1'],
      [
        '11: `dawn-1` is a progression for major keys, and the song is in A minor → one of `night-1`',
      ],
    ],
    [
      'a progression that is not there',
      ['i | VI | III | VII', 'nigt-1'],
      [
        '11: there is no progression `nigt-1` → chords such as `i | VI | III | VII`, or a progression: `night-1`. The others are `dawn-1`',
      ],
    ],
    [
      'a missing mood',
      [', space 0.5', ''],
      [
        '14: `space` is missing → all six moods: `moods: energy 0.5, density 0.8, tension 0.3, brightness 0.5, space 0.5, variation 0.3`',
      ],
    ],
    [
      'a mood in percent',
      ['density 0.8', 'density 80'],
      ['14: `80` is too high for `density` → a number from 0 to 1'],
    ],
    [
      'a mood in its own line',
      ['moods:', 'energy: 0.5\nmoods:'],
      ['14: the moods are all in one line → `energy 0.5` in the line `moods:`'],
    ],
    ['a short key', ['A minor', 'Am'], ['3: `Am` is not a key → `A minor`']],
    [
      'a missing line',
      ['tempo: 100\n', ''],
      ['1: `song-1` has no `tempo` → a line such as `tempo: 100`'],
    ],
    [
      'a loop to nowhere',
      ['loop: verse', 'loop: chorus'],
      ['7: there is no section `chorus` to go on with → one of `verse`'],
    ],
  ]
  it.each(cases)('is explained: %s', (_, change, expected) => {
    expect(problemsOf(SHEET, change)).toEqual(expected)
  })

  const placed: [string, string, string[]][] = [
    [
      'a range with a line',
      'bass: roll-1 bars 5-8',
      [
        '13: `bars 5-8` cannot be read → `roll-1 bars 5 to 8`, counted from the start of the section',
      ],
    ],
    [
      'only a start',
      'bass: roll-1 from bar 5',
      [
        '13: `from bar 5` cannot be read → `roll-1 bars 5 to 8`, counted from the start of the section',
      ],
    ],
    [
      'only an end',
      'bass: roll-1 until bar 4',
      [
        '13: `until bar 4` cannot be read → `roll-1 bars 1 to 4`, counted from the start of the section',
      ],
    ],
    [
      'a range in brackets',
      'bass: roll-1 (bars 5 to 8)',
      [
        '13: `(bars 5 to 8)` cannot be read → `roll-1 bars 5 to 8`, counted from the start of the section',
      ],
    ],
    [
      'one bar',
      'bass: roll-1 bar 5',
      [
        '13: `bar 5` cannot be read → `roll-1 bars 5 to 8`, counted from the start of the section',
      ],
    ],
    [
      'bars of the whole song',
      'bass: roll-1 bars 13 to 16',
      [
        '13: `bars 13 to 16` goes past the end, because the section has 8 bars → bars from 1 to 8. They count from 1 again in each section',
      ],
    ],
    [
      'bars from zero',
      'bass: roll-1 bars 0 to 4',
      [
        '13: `bars 0 to 4` are no bars → the first bar and the last one, such as `bars 5 to 8`',
      ],
    ],
    [
      'bars the wrong way round',
      'bass: roll-1 bars 8 to 5',
      [
        '13: `bars 8 to 5` are no bars → the first bar and the last one, such as `bars 5 to 8`',
      ],
    ],
    [
      'a choice without a comma',
      'bass: roll-1 glide-1',
      [
        '13: `glide-1` cannot be read → a comma between names: `roll-1, glide-1`',
      ],
    ],
    [
      'a choice with a word',
      'bass: roll-1 or glide-1',
      [
        '13: `or glide-1` cannot be read → a comma between names: `roll-1, glide-1`',
      ],
    ],
    [
      'the same pattern twice',
      'bass: roll-1, roll-1',
      ['13: `roll-1` is here twice → each pattern once'],
    ],
    [
      'a wrong name in a choice',
      'bass: roll-1, glde-1 bars 5 to 8',
      [
        '13: there is no pattern `glde-1` → a pattern for bass: `glide-1`. The others are `roll-1`, `octaves-1`',
      ],
    ],
    [
      'a fill away from the end of a phrase',
      'fill: toms-1 bars 1 to 4',
      [
        '13: no phrase ends in `bars 1 to 4`, so the fill never plays → bars with the end of a phrase, which here is bar 8',
      ],
    ],
  ]
  it.each(placed)('is explained: %s', (_, line, expected) => {
    expect(problemsOf(SHEET, ['bass: roll-1', line])).toEqual(expected)
  })

  it('is explained: bars that are counted from the start of the song', () => {
    const second = SHEET.slice(SHEET.indexOf('section:'))
      .replace('verse', 'chorus')
      .replace('roll-1', 'roll-1 bars 13 to 16')
    const { problems } = readItems(`${SHEET}\n\n${second}`, outrun)
    expect(problems.map(({ right }) => right)).toEqual([
      '`bars 5 to 8`, because bars count from 1 again in each section',
    ])
  })

  const moving: [string, string, string[]][] = [
    [
      'an arrow',
      'density 0.4 -> 0.8',
      [
        '14: `0.4 -> 0.8` is not a number for `density` → `density 0.4`, or `density 0.4 to 0.8` if it moves through the section',
      ],
    ],
    [
      'a line',
      'density 0.4-0.8',
      [
        '14: `0.4-0.8` is not a number for `density` → `density 0.4`, or `density 0.4 to 0.8` if it moves through the section',
      ],
    ],
    [
      'no second number',
      'density 0.4 to',
      [
        '14: `0.4 to` is not a number for `density` → `density 0.4`, or `density 0.4 to 0.8` if it moves through the section',
      ],
    ],
    [
      'a second number that is too high',
      'density 0.4 to 1.2',
      ['14: `1.2` is too high for `density` → a number from 0 to 1'],
    ],
    [
      'the word from',
      'density from 0.4 to 0.8',
      [
        '14: `from 0.4 to 0.8` is not a number for `density` → `density 0.4`, or `density 0.4 to 0.8` if it moves through the section',
      ],
    ],
    [
      'three numbers',
      'density 0.4 to 0.8 to 0.2',
      [
        '14: `0.4 to 0.8 to 0.2` is not a number for `density` → `density 0.4`, or `density 0.4 to 0.8` if it moves through the section',
      ],
    ],
    [
      'another name',
      'densty 0.8',
      [
        '14: `densty` is not a mood → `density`. The others are `energy`, `tension`, `brightness`, `space`, `variation`',
      ],
    ],
  ]
  it.each(moving)('is explained: a mood with %s', (_, mood, expected) => {
    expect(problemsOf(SHEET, ['density 0.8', mood])).toEqual(expected)
  })

  it('is explained: a pattern that is longer than a phrase', () => {
    const text = SHEET.replace('phrase: 8', 'phrase: 2')
    expect(problemsOf(text, ['bass: roll-1', 'lead: hook-1'])).toEqual([
      '13: `hook-1` has 4 bars, and a phrase has 2 → a pattern of up to 2 bars, because it starts again with each phrase',
    ])
  })

  it('is not reported a second time where a broken pattern is used', () => {
    const text = `${DRUMS.replace('X..o', 'X..0')}\n\n${SHEET.replace('drive-1', 'groove-1')}`
    expect(readItems(text, outrun).problems).toHaveLength(1)
  })

  it('is not looked for in the library when there is none', () => {
    expect(readItems(SHEET.replace('roll-1', 'mine-1')).problems).toEqual([])
  })
})

describe('reading', () => {
  it('finds all problems at once, and keeps what is right', () => {
    const text = `${DRUMS.replace('X..o', 'X..0')}\n\n${BASS}\n\n${PROGRESSION.replace('VI |', 'bVI |')}`
    const { items, problems } = readItems(text)
    expect(items.map((item) => item.name)).toEqual(['low-1'])
    expect(problems.map((problem) => problem.item)).toEqual([
      'groove-1',
      'turn-1',
    ])
  })

  it('shows the place', () => {
    const text = DRUMS.replace('X..o', 'X...o')
    expect(formatProblems(readItems(text).problems, text)).toBe(
      `groove-1, line 10: beat 4 of \`snare\` has 5 signs, and a beat has 4
    snare   .... X... .... X...o
                           ^^^^^
    right: one sign for each of 4 e + a`
    )
  })

  it('never fails, whatever is in the text', () => {
    const rng = new Rng('mess')
    const signs = 'xXo.-~^v|:# \n19iV'.split('')
    const source = writeItems([
      ...Object.values(outrun.progressions),
      ...Object.values(outrun.patterns),
      sampleSheet,
    ])
    for (let round = 0; round < 300; round++) {
      const letters = source.split('')
      for (let change = 0; change < 40; change++) {
        letters.splice(
          rng.range(0, letters.length - 1),
          rng.range(0, 2),
          rng.pick(signs)
        )
      }
      const text = letters.join('')
      const { items, problems } = readItems(text, outrun)
      expect(items.length + problems.length).toBeGreaterThan(0)
      expect(formatProblems(problems, text)).not.toContain('undefined')
    }
  })
})
