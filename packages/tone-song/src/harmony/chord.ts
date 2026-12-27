import { CHORD_FORMULAS, type ChordFormulaName } from '@heygrady/tone-harmony'
import { NOTE_NAMES } from '@heygrady/tone-midi'
import { type Key, nameStep } from './key.js'

/** A chord of the song in its key. */
export interface Chord {
  /** As it is written in the sheet, such as `VI` */
  numeral: string
  /** As musicians call it, such as `F` or `Am7` */
  name: string
  /** The root from 0 (C) to 11 (B) */
  root: number
  /** Half steps from the root to each note, from low to high */
  intervals: readonly number[]
}

export type ChordReading =
  | { chord: Chord }
  | { chord?: undefined; wrong: string; right: string }

/** The endings of a numeral, for a chord with a major and with a minor third. */
const ENDINGS: Record<
  string,
  { major?: ChordFormulaName; minor?: ChordFormulaName }
> = {
  '': { major: 'major', minor: 'minor' },
  '5': { major: '5', minor: '5' },
  '6': { major: '6', minor: 'm6' },
  '7': { major: '7', minor: 'm7' },
  '9': { major: '9', minor: 'm9' },
  maj7: { major: 'maj7', minor: 'mMaj7' },
  maj9: { major: 'maj9' },
  add9: { major: 'add9', minor: 'madd9' },
  sus2: { major: 'sus2', minor: 'sus2' },
  sus4: { major: 'sus4', minor: 'sus4' },
  dim: { minor: 'diminished' },
  dim7: { minor: 'dim7' },
  aug: { major: 'augmented' },
}

const ENDINGS_HELP =
  'a numeral can end in 5, 6, 7, 9, maj7, maj9, add9, sus2, sus4, dim, dim7 or aug'

/** How chord names end. */
const NAMES: Partial<Record<ChordFormulaName, string>> = {
  major: '',
  minor: 'm',
  diminished: 'dim',
  augmented: 'aug',
}

/** Other ways to write an ending, and how it is written here. */
const OTHER_ENDINGS: Record<string, string> = {
  '°': 'dim',
  o: 'dim',
  '°7': 'dim7',
  o7: 'dim7',
  '+': 'aug',
  M7: 'maj7',
  Maj7: 'maj7',
  '^7': 'maj7',
  Δ: 'maj7',
  sus: 'sus4',
  m: '',
  m7: '7',
  min7: '7',
}

const NUMERALS = ['i', 'ii', 'iii', 'iv', 'v', 'vi', 'vii']
const MAJOR_SCALE = [0, 2, 4, 5, 7, 9, 11]

const NUMERAL = /^([b#]?)(VII|VI|IV|V|III|II|I|vii|vi|iv|v|iii|ii|i)(.*)$/
const LETTER_CHORD = /^([A-G])([b#]?)(m(?!aj))?([a-z0-9]*)$/

function nameChord(
  key: Key,
  step: number,
  root: number,
  formula: ChordFormulaName
): string {
  return nameStep(key, step, root) + (NAMES[formula] ?? formula)
}

/** The numeral for a chord such as `Am`, to put into a message. */
function toNumeral(text: string, key: Key): string | undefined {
  const [, letter, accidental, minor, ending = ''] =
    LETTER_CHORD.exec(text) ?? []
  if (letter === undefined) return
  for (const [step, numeral] of NUMERALS.entries()) {
    const interval = key.scale[step] ?? 0
    for (const [sign, shift] of [
      ['', 0],
      ['b', -1],
      ['#', 1],
    ] as const) {
      const name = nameStep(key, step, (key.root + interval + shift + 12) % 12)
      if (name !== letter + (accidental ?? '')) continue
      const isMinor = minor !== undefined || ending.startsWith('dim')
      const written = sign + (isMinor ? numeral : numeral.toUpperCase())
      if (readChord(written + ending, key).chord) return written + ending
    }
  }
  return
}

/**
 * Read a chord of a sheet, such as `VI`, `bVII` or `ivadd9`.
 *
 * Capitals are chords with a major third, small letters have a minor third. The
 * number counts the steps of the key's own scale: `VI` in A minor is F.
 */
export function readChord(numeral: string, key: Key): ChordReading {
  const where = `${key.tonic} ${key.mode}`
  const [, accidental, roman, ending] = NUMERAL.exec(numeral) ?? []
  if (accidental === undefined || roman === undefined || ending === undefined) {
    const other = toNumeral(numeral, key)
    return {
      wrong: `\`${numeral}\` is not a numeral`,
      right: other
        ? `\`${other}\`, which is ${numeral} in ${where}`
        : 'a numeral such as `i`, `VI`, `V7` or `ivadd9`',
    }
  }

  const step = NUMERALS.indexOf(roman.toLowerCase())
  const interval = key.scale[step] ?? 0
  const isMajor = roman === roman.toUpperCase()

  const other = OTHER_ENDINGS[ending]
  const kind = Object.hasOwn(ENDINGS, ending) ? ENDINGS[ending] : undefined
  if (!kind) {
    return {
      wrong: ending.startsWith('/')
        ? `\`${numeral}\` names a second note after \`/\`, which a sheet cannot do`
        : `\`${numeral}\` has the unknown ending \`${ending}\``,
      right:
        other === undefined
          ? ending.startsWith('/')
            ? `\`${accidental}${roman}\``
            : ENDINGS_HELP
          : `\`${accidental}${roman}${other}\``,
    }
  }
  const formula = isMajor ? kind.major : kind.minor
  if (!formula) {
    const swapped = isMajor ? roman.toLowerCase() : roman.toUpperCase()
    return {
      wrong: `\`${numeral}\`: a chord with ${isMajor ? 'a major' : 'a minor'} third has no \`${ending}\``,
      right: `\`${accidental}${swapped}${ending}\``,
    }
  }

  const nameOf = (shift: number, chord: ChordFormulaName): string =>
    nameChord(key, step, (key.root + interval + shift + 12) % 12, chord)

  // In a minor key the third, sixth and seventh step are low already.
  const lowered = interval < (MAJOR_SCALE[step] ?? 0)
  if (accidental === 'b' && lowered) {
    return {
      wrong: `\`${numeral}\` would be ${NOTE_NAMES[(key.root + interval + 11) % 12]}${NAMES[formula] ?? formula}, because the ${key.mode} scale has a low ${roman.toUpperCase()} by itself`,
      right: `\`${roman}${ending}\`, which is ${nameOf(0, formula)} in ${where}`,
    }
  }
  if (accidental === '' && lowered && step === 6 && ending.startsWith('dim')) {
    return {
      wrong: `\`${numeral}\` would be ${nameOf(0, formula)}`,
      right: `\`#${numeral}\`, which is ${nameOf(1, formula)} in ${where}, or \`VII\`, which is ${nameOf(0, 'major')}`,
    }
  }

  const shift = accidental === 'b' ? -1 : accidental === '#' ? 1 : 0
  const root = (key.root + interval + shift + 12) % 12
  return {
    chord: {
      numeral,
      name: nameChord(key, step, root, formula),
      root,
      intervals: CHORD_FORMULAS[formula],
    },
  }
}

/** Chords that take a seventh and a ninth when the music gets tense. */
const CAN_GROW: ReadonlySet<string> = new Set([
  '0,4,7',
  '0,3,7',
  '0,4,7,10',
  '0,4,7,11',
  '0,3,7,10',
])

const FORMULA_BY_INTERVALS = new Map(
  (Object.entries(CHORD_FORMULAS) as [ChordFormulaName, number[]][]).map(
    ([name, intervals]) => [intervals.join(), name]
  )
)

/**
 * Add the notes that make a chord want to move on: from a tension of 0.5 the
 * seventh, and from 0.75 the ninth as well. They are taken from the scale. A ninth
 * that would rub against the root is left out.
 */
export function addTension(chord: Chord, key: Key, tension: number): Chord {
  if (tension < 0.5 || !CAN_GROW.has(chord.intervals.join())) return chord
  const inScale = (interval: number): boolean =>
    key.scale.includes((chord.root + interval - key.root + 24) % 12)

  let intervals = chord.intervals
  if (intervals.length === 3) {
    const seventh = [10, 11].find(inScale)
    if (seventh !== undefined) intervals = [...intervals, seventh]
  }
  if (tension >= 0.75 && intervals.length === 4 && inScale(14)) {
    intervals = [...intervals, 14]
  }

  const before = FORMULA_BY_INTERVALS.get(chord.intervals.join())
  const after = FORMULA_BY_INTERVALS.get(intervals.join())
  if (!before || !after || before === after) return chord
  const ending = NAMES[before] ?? before
  const rootName = chord.name.slice(0, chord.name.length - ending.length)
  return { ...chord, intervals, name: rootName + (NAMES[after] ?? after) }
}

export const NUMERAL_EXAMPLE = 'i | VI | III | VII'
