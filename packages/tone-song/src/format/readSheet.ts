import { NUMERAL_EXAMPLE, readChord } from '../harmony/chord.js'
import {
  effectiveSectionKey,
  isMode,
  type Key,
  type Mode,
  MODES,
  readKey,
} from '../harmony/key.js'
import { findProgression } from '../makeLibrary.js'
import {
  type ChordBars,
  type Library,
  PATTERN_PARTS,
  type Section,
  SECTION_MOMENTS,
  type SectionMoment,
  type SongSheet,
} from '../types.js'
import { type Block, type Field, isField } from './lines.js'
import { choices, nearest } from './nearest.js'
import type { Report } from './Problem.js'
import { NAME, readFields, readName, readNumber } from './readFields.js'
import { readHarmony } from './readHarmony.js'
import { readLayer } from './readLayer.js'
import { isMood, MOODS_EXAMPLE, readMoods } from './readMoods.js'

export const TEMPO_RANGE = [40, 220] as const
export const PHRASE_RANGE = [1, 32] as const
export const SECTION_RANGE = [1, 256] as const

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
  {
    key,
    phrase,
    first,
  }: { key: Key | undefined; phrase: number | undefined; first: number },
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
    [
      'bars',
      'moment',
      'harmonicPush',
      'preDropRoll',
      'keyShift',
      'modeShift',
      'harmony',
      ...PATTERN_PARTS,
      'moods',
      'note',
    ],
    report
  )
  need(found, SECTION_LINES, start, report)

  const barsField = found.get('bars')
  const bars = barsField && readNumber(barsField, SECTION_RANGE, report)

  let keyShift: number | undefined
  const keyShiftField = found.get('keyShift')
  if (keyShiftField) {
    const parsed = Number(keyShiftField.value.text)
    if (Number.isInteger(parsed) && parsed >= -12 && parsed <= 12) {
      keyShift = parsed
    } else {
      report(
        keyShiftField.value,
        `\`${keyShiftField.value.text}\` is not a semitone shift`,
        'an integer from -12 to 12'
      )
    }
  }

  let modeShift: Mode | undefined
  const modeShiftField = found.get('modeShift')
  if (modeShiftField) {
    const raw = modeShiftField.value.text.trim()
    if (isMode(raw)) {
      modeShift = raw
    } else {
      report(
        modeShiftField.value,
        `\`${raw}\` is not a mode`,
        `one of: ${MODES.join(', ')}`
      )
    }
  }

  const sectionKey =
    key && (keyShift !== undefined || modeShift !== undefined)
      ? effectiveSectionKey(
          { key: `${key.tonic} ${key.mode}` },
          { keyShift, modeShift }
        )
      : key

  let harmony: Section['harmony'] | undefined
  const chords = found.get('harmony')
  if (chords && sectionKey) {
    const { text } = chords.value
    const isName =
      NAME.test(text) &&
      !readChord(text, sectionKey).chord &&
      !/^[a-g](b|m|\d)?$/i.test(text)
    if (!isName) {
      harmony = readHarmony(chords.value, sectionKey, report)
      if (harmony && bars) checkFit(harmony, bars, chords, report)
    } else {
      harmony = text
      const progression = library && findProgression(library, text)
      if (progression && progression.mode !== sectionKey.mode) {
        report(
          chords.value,
          `\`${text}\` is a progression for ${progression.mode} keys, and the song is in ${sectionKey.tonic} ${sectionKey.mode}`,
          choices(
            text,
            Object.values(library.progressions)
              .filter((p) => p.mode === sectionKey.mode)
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

  const layers: Section['layers'] = {}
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
    const layer = readLayer(
      part,
      field,
      { start: first, bars, phrase },
      library,
      isBroken,
      report
    )
    if (layer) layers[part] = layer
  }

  const moodsField = found.get('moods')
  const moods = moodsField && readMoods(moodsField, report)
  if (name === undefined || !bars || harmony === undefined || !moods) return

  const section: Section = { name, bars, harmony, layers, moods }
  if (keyShift !== undefined && keyShift !== 0) section.keyShift = keyShift
  if (modeShift !== undefined) section.modeShift = modeShift
  const momentField = found.get('moment')
  if (momentField) {
    const raw = momentField.value.text
    if ((SECTION_MOMENTS as readonly string[]).includes(raw)) {
      section.moment = raw as SectionMoment
    } else {
      report(
        momentField.value,
        `\`${raw}\` is not a section moment`,
        `one of: ${SECTION_MOMENTS.join(', ')}`
      )
    }
  }
  const pushField = found.get('harmonicPush')
  if (pushField) {
    const raw = pushField.value.text.toLowerCase()
    if (raw === 'true') section.harmonicPush = true
    else if (raw !== 'false') {
      report(
        pushField.value,
        `\`${pushField.value.text}\` is not a boolean`,
        '`true` or `false`'
      )
    }
  }
  const rollField = found.get('preDropRoll')
  if (rollField) {
    const raw = rollField.value.text.toLowerCase()
    if (raw === 'true') section.preDropRoll = true
    else if (raw !== 'false') {
      report(
        rollField.value,
        `\`${rollField.value.text}\` is not a boolean`,
        '`true` or `false`'
      )
    }
  }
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
  let first = 0
  for (const sectionBlock of blocks) {
    const { value } = sectionBlock.start
    const other = starts.get(value.text)
    if (other) {
      report(
        value,
        `there are two sections \`${value.text}\`, the first in line ${other.value.line}`,
        `a name of its own, such as \`${value.text}-2\``
      )
    } else {
      starts.set(value.text, sectionBlock.start)
    }
    const section = readSection(
      sectionBlock,
      { key, phrase, first },
      library,
      isBroken,
      report
    )
    if (section) sections.push(section)
    // Also when something else in the section is wrong.
    const bars = sectionBlock.fields.find(({ key: k }) => k.text === 'bars')
    first += Number(bars?.value.text) || 0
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
