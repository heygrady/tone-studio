import { NUMERAL_EXAMPLE, readChord } from '../harmony/chord.js'
import { type Key, MODES, readKey } from '../harmony/key.js'
import { findPattern, findProgression } from '../makeLibrary.js'
import {
  type ChordBars,
  type Library,
  type Mood,
  MOODS,
  type Moods,
  PATTERN_PARTS,
  type Section,
  type SongSheet,
} from '../types.js'
import { type Block, type Field, isField } from './lines.js'
import { choices, nearest } from './nearest.js'
import type { Report } from './Problem.js'
import { NAME, readFields, readName, readNumber } from './readFields.js'
import { readHarmony } from './readHarmony.js'

export const TEMPO_RANGE = [40, 220] as const
export const PHRASE_RANGE = [1, 32] as const
export const SECTION_RANGE = [1, 256] as const

const MOODS_EXAMPLE =
  '`moods: energy 0.5, density 0.8, tension 0.3, brightness 0.5, space 0.5, variation 0.3`'

const SHEET_LINES: Record<string, string> = {
  style: '`style: outrun`',
  key: '`key: A minor`',
  tempo: '`tempo: 100`',
  seed: '`seed: 1`',
  phrase: '`phrase: 8`, the number of bars in a phrase',
}

const SECTION_LINES: Record<string, string> = {
  bars: '`bars: 16`',
  harmony: `\`harmony: ${NUMERAL_EXAMPLE}\`, or the name of a progression`,
  moods: MOODS_EXAMPLE,
}

function isMood(name: string): name is Mood {
  return (MOODS as readonly string[]).includes(name)
}

function readMoods(field: Field, report: Report): Moods | undefined {
  const { value } = field
  const moods: Partial<Moods> = {}
  let isRight = true
  let name: string | undefined
  let at = value
  const missesNumber = (): void => {
    if (name === undefined) return
    isRight = false
    report(
      at,
      `\`${name}\` has no number`,
      `a number from 0 to 1, such as \`${name} 0.5\``
    )
  }

  for (const match of value.text.matchAll(/[^\s,:=]+/g)) {
    const [word] = match
    const here = {
      text: word,
      line: value.line,
      column: value.column + match.index,
      width: word.length,
    }
    const number = Number(word)
    if (Number.isNaN(number)) {
      missesNumber()
      name = word
      at = here
      if (!isMood(word)) {
        isRight = false
        report(here, `\`${word}\` is not a mood`, choices(word, MOODS))
      } else if (moods[word] !== undefined) {
        isRight = false
        report(here, `\`${word}\` is here twice`, 'each of the six moods once')
      }
      continue
    }
    if (name === undefined || number < 0 || number > 1) {
      isRight = false
      report(
        here,
        name === undefined
          ? `\`${word}\` belongs to no mood`
          : `\`${word}\` is too ${number < 0 ? 'low' : 'high'} for \`${name}\``,
        name === undefined
          ? 'the name of a mood, then its number'
          : 'a number from 0 to 1'
      )
    } else if (isMood(name)) {
      moods[name] = number
    }
    name = undefined
  }
  missesNumber()

  const missing = MOODS.filter((mood) => moods[mood] === undefined)
  if (isRight && missing.length > 0) {
    isRight = false
    report(
      field.key,
      `${missing.map((mood) => `\`${mood}\``).join(' and ')} ${missing.length === 1 ? 'is' : 'are'} missing`,
      `all six moods: ${MOODS_EXAMPLE}`
    )
  }
  if (!isRight) return
  // In a fixed order, so that the text is always the same.
  return Object.fromEntries(MOODS.map((mood) => [mood, moods[mood]])) as Moods
}

function need(
  found: ReadonlyMap<string, Field>,
  lines: Record<string, string>,
  start: Field,
  report: Report
): void {
  for (const [key, line] of Object.entries(lines)) {
    if (found.has(key)) continue
    report(
      start.value,
      `\`${start.value.text}\` has no \`${key}\``,
      `a line such as ${line}`
    )
  }
}

function checkFit(
  harmony: ChordBars,
  bars: number,
  field: Field,
  report: Report
): void {
  if (bars % harmony.length === 0) return
  const fitting = Array.from({ length: bars }, (_, i) => i + 1).filter(
    (n) => bars % n === 0 && n <= 16
  )
  report(
    field.value,
    `the harmony has ${harmony.length} bars, and does not come out even in a section of ${bars}`,
    `${fitting.join(', ')} bars of chords`
  )
}

interface SectionBlock {
  start: Field
  fields: Field[]
}

function readSection(
  { start, fields }: SectionBlock,
  { key, phrase }: { key: Key | undefined; phrase: number | undefined },
  library: Library | undefined,
  isBroken: (name: string) => boolean,
  report: Report
): Section | undefined {
  const name = readName(start, report)
  for (const { key: mood, value } of fields) {
    if (!isMood(mood.text)) continue
    report(
      mood,
      'the moods are all in one line',
      `\`${mood.text} ${value.text}\` in the line \`moods:\``
    )
  }
  const found = readFields(
    fields.filter((field) => !isMood(field.key.text)),
    ['bars', 'harmony', ...PATTERN_PARTS, 'moods', 'note'],
    report
  )
  need(found, SECTION_LINES, start, report)

  const barsField = found.get('bars')
  const bars = barsField && readNumber(barsField, SECTION_RANGE, report)

  let harmony: Section['harmony'] | undefined
  const chords = found.get('harmony')
  if (chords && key) {
    const { text } = chords.value
    const isName =
      NAME.test(text) &&
      !readChord(text, key).chord &&
      !/^[a-g](b|m|\d)?$/i.test(text)
    if (!isName) {
      harmony = readHarmony(chords.value, key, report)
      if (harmony && bars) checkFit(harmony, bars, chords, report)
    } else {
      harmony = text
      const progression = library && findProgression(library, text)
      if (progression && progression.mode !== key.mode) {
        report(
          chords.value,
          `\`${text}\` is a progression for ${progression.mode} keys, and the song is in ${key.tonic} ${key.mode}`,
          choices(
            text,
            Object.values(library.progressions)
              .filter((p) => p.mode === key.mode)
              .map((p) => p.name)
          )
        )
      } else if (progression && bars) {
        checkFit(progression.harmony, bars, chords, report)
      } else if (library && !progression && !isBroken(text)) {
        report(
          chords.value,
          `there is no progression \`${text}\``,
          `chords such as \`${NUMERAL_EXAMPLE}\`, or a progression: ${choices(text, Object.keys(library.progressions))}`
        )
      }
    }
  }

  const patterns: Section['patterns'] = {}
  for (const part of PATTERN_PARTS) {
    const field = found.get(part)
    if (!field) continue
    const { text } = field.value
    if (part === 'chords' && looksLikeChords(text, key)) {
      report(
        field.key,
        '`chords` is the pattern in which the chords are played',
        `the chords themselves in \`harmony: ${text}\``
      )
      continue
    }
    const wanted = readName(field, report)
    if (wanted === undefined) continue
    patterns[part] = wanted
    if (!library || isBroken(wanted)) continue

    const pattern = findPattern(library, wanted)
    const others = Object.values(library.patterns)
      .filter((p) => p.part === part)
      .map((p) => p.name)
    if (!pattern) {
      report(
        field.value,
        `there is no pattern \`${wanted}\``,
        `a pattern for ${part}: ${choices(wanted, others)}`
      )
    } else if (pattern.part !== part) {
      report(
        field.value,
        `\`${wanted}\` is a pattern for ${pattern.part}, not for ${part}`,
        `a pattern for ${part}: ${choices(wanted, others)}`
      )
    } else if (phrase && pattern.bars.length > phrase) {
      report(
        field.value,
        `\`${wanted}\` has ${pattern.bars.length} bars, and a phrase has ${phrase}`,
        `a pattern of up to ${phrase} bars, because it starts again with each phrase`
      )
    }
  }

  const moodsField = found.get('moods')
  const moods = moodsField && readMoods(moodsField, report)
  if (name === undefined || !bars || harmony === undefined || !moods) return

  const section: Section = { name, bars, harmony, patterns, moods }
  const note = found.get('note')
  if (note) section.note = note.value.text
  return section
}

/** Whether somebody wrote chords where the name of a pattern belongs. */
function looksLikeChords(text: string, key: Key | undefined): boolean {
  return text.includes('|') || (!!key && !!readChord(text, key).chord)
}

function readKeyField(field: Field, report: Report): Key | undefined {
  const key = readKey(field.value.text)
  if (key) return key
  const [, letter = '', sign = '', rest = ''] =
    /^([A-Ga-g])([b#]?)\s*(.*)$/.exec(field.value.text) ?? []
  const mode = /^(m|min|moll|)$/i.test(rest)
    ? rest === ''
      ? 'major'
      : 'minor'
    : nearest(rest.toLowerCase(), MODES)
  const meant = letter && mode && `${letter.toUpperCase()}${sign} ${mode}`
  report(
    field.value,
    `\`${field.value.text}\` is not a key`,
    meant && readKey(meant)
      ? `\`${meant}\``
      : `a note and a mode, such as \`A minor\` or \`Bb major\`. The modes are ${MODES.join(', ')}`
  )
  return
}

export function readSheet(
  block: Block,
  name: string,
  library: Library | undefined,
  isBroken: (name: string) => boolean,
  report: Report
): SongSheet | undefined {
  const head: Field[] = []
  const blocks: SectionBlock[] = []
  for (const line of block.lines) {
    if (!isField(line)) {
      report(
        line.label,
        'a sheet has no rows',
        'a line such as `bass: roll-1`. The steps are in the pattern'
      )
    } else if (line.key.text === 'section') {
      blocks.push({ start: line, fields: [] })
    } else {
      const section = blocks.at(-1)
      if (section) section.fields.push(line)
      else head.push(line)
    }
  }

  const found = readFields(
    head,
    ['style', 'key', 'tempo', 'seed', 'phrase', 'loop', 'note'],
    report
  )
  need(found, SHEET_LINES, block.start, report)

  const styleField = found.get('style')
  const style = styleField && readName(styleField, report)
  const keyField = found.get('key')
  const key = keyField && readKeyField(keyField, report)
  const tempoField = found.get('tempo')
  const tempo = tempoField && readNumber(tempoField, TEMPO_RANGE, report)
  const phraseField = found.get('phrase')
  const phrase = phraseField && readNumber(phraseField, PHRASE_RANGE, report)
  const seedField = found.get('seed')
  const seed = seedField?.value.text
  if (seedField && /\s/.test(seedField.value.text)) {
    report(seedField.value, 'a seed is one word', '`seed: 1`')
  }

  const sections: Section[] = []
  const starts = new Map<string, Field>()
  for (const sectionBlock of blocks) {
    const { value } = sectionBlock.start
    const first = starts.get(value.text)
    if (first) {
      report(
        value,
        `there are two sections \`${value.text}\`, the first in line ${first.value.line}`,
        `a name of its own, such as \`${value.text}-2\``
      )
    } else {
      starts.set(value.text, sectionBlock.start)
    }
    const section = readSection(
      sectionBlock,
      { key, phrase },
      library,
      isBroken,
      report
    )
    if (section) sections.push(section)
  }
  if (blocks.length === 0) {
    report(
      block.start.value,
      `\`${name}\` has no sections`,
      'a line `section: intro`, and under it its bars, harmony, patterns and moods'
    )
  }

  const loop = found.get('loop')
  if (loop && blocks.length > 0 && !starts.has(loop.value.text)) {
    report(
      loop.value,
      `there is no section \`${loop.value.text}\` to go on with`,
      choices(loop.value.text, [...starts.keys()])
    )
  }

  if (!style || !key || !tempo || !phrase || seed === undefined) return
  const sheet: SongSheet = {
    kind: 'sheet',
    name,
    style,
    key: `${key.tonic} ${key.mode}`,
    tempo,
    seed,
    phrase,
    sections,
  }
  if (loop) sheet.loop = loop.value.text
  const note = found.get('note')
  if (note) sheet.note = note.value.text
  return sheet
}
