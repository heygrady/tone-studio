import { STEPS_PER_BAR } from '@heygrady/tone-midi'
import { isDrumVoice, DRUM_VOICES } from '../drums.js'
import {
  type Pattern,
  PATTERN_PARTS,
  type PatternBar,
  type PatternPart,
} from '../types.js'
import {
  type Block,
  type Field,
  isField,
  type Row,
  type Word,
} from './lines.js'
import { choices } from './nearest.js'
import type { Place, Report } from './Problem.js'
import { readFields } from './readFields.js'
import {
  BEATS_PER_BAR,
  COUNT,
  countStep,
  EMPTY_ROW,
  groupSteps,
  hasNotes,
  isNote,
  MARK_ROWS,
  ROWS,
  type RowKind,
  STEPS_PER_BEAT,
  writeRow,
} from './signs.js'

/** Names that others use for the drums. */
const OTHER_DRUMS: Record<string, string> = {
  bd: 'kick',
  kik: 'kick',
  sd: 'snare',
  sn: 'snare',
  cp: 'clap',
  hh: 'hat',
  ch: 'hat',
  hihat: 'hat',
  hats: 'hat',
  closed: 'hat',
  oh: 'open',
  openhat: 'open',
  ohat: 'open',
  tom: 'tommid',
  tom1: 'tomhi',
  tom2: 'tommid',
  tom3: 'tomlo',
  cymbal: 'crash',
  cc: 'crash',
  tambourine: 'tamb',
}

const OTHER_ROWS: Record<string, string> = {
  bass: 'notes',
  arp: 'notes',
  lead: 'notes',
  note: 'notes',
  oct: 'octave',
  accent: 'loud',
  acc: 'loud',
  vel: 'loud',
  chords: 'chord',
}

function isPart(name: string): name is PatternPart {
  return (PATTERN_PARTS as readonly string[]).includes(name)
}

const BAR_ONE = `bar 1   ${COUNT}`

interface Bar {
  at: Place
  steps: PatternBar
  /** Where each row is, to point at its signs */
  rows: Map<string, Row>
}

/** Where the sign of a step is. */
function placeOf(row: Row, step: number): Place {
  let left = step
  for (const group of row.groups) {
    if (left < group.width) {
      return { line: group.line, column: group.column + left, width: 1 }
    }
    left -= group.width
  }
  return row.label
}

function readSteps(
  row: Row,
  kind: RowKind,
  report: Report
): string | undefined {
  const { label, groups } = row
  const last = groups.at(-1)
  if (!last) {
    report(
      label,
      `\`${label.text}\` is empty`,
      `\`${writeRow(label.text, EMPTY_ROW)}\``
    )
    return
  }
  const first = groups[0] ?? last
  const whole: Place = {
    line: first.line,
    column: first.column,
    width: last.column + last.width - first.column,
  }
  const steps = groups.map((group) => group.text).join('')

  if (steps.includes('|')) {
    report(
      whole,
      `\`${label.text}\` has a bar line`,
      'a row is one bar and has no bar lines. The next bar goes below, under `bar 2`'
    )
    return
  }

  let isRight = true
  if (groups.length === 1 && first.width !== STEPS_PER_BAR) {
    isRight = false
    report(
      whole,
      `\`${label.text}\` has ${first.width} signs, and a bar has ${STEPS_PER_BAR}. In fours it is \`${groupSteps(steps)}\``,
      'write it like that, with 4 signs in each of the 4 groups'
    )
  } else if (groups.length > 1) {
    for (const [beat, group] of groups.entries()) {
      if (group.width === STEPS_PER_BEAT || beat >= BEATS_PER_BAR) continue
      isRight = false
      report(
        group,
        `beat ${beat + 1} of \`${label.text}\` has ${group.width} ${group.width === 1 ? 'sign' : 'signs'}, and a beat has 4`,
        `one sign for each of ${beat + 1} e + a`
      )
    }
    if (groups.length !== BEATS_PER_BAR) {
      isRight = false
      const missing = BEATS_PER_BAR - groups.length
      report(
        whole,
        `\`${label.text}\` has ${groups.length} beats, and a bar has 4`,
        missing > 0
          ? `add ${missing}, \`....\` for a silent one`
          : 'take out the last ones, or put them into the next bar'
      )
    }
  }

  for (const group of groups) {
    for (const [index, sign] of group.text.split('').entries()) {
      if (kind.signs.includes(sign)) continue
      isRight = false
      report(
        { line: group.line, column: group.column + index, width: 1 },
        `\`${sign}\` is not a sign for \`${label.text}\``,
        kind.help
      )
    }
  }
  return isRight ? steps : undefined
}

/** The number after `bar`, and the count over the steps. */
function readBarLine(row: Row, expected: number, report: Report): void {
  const [number, ...count] = row.groups
  const right = `\`bar ${expected}   ${COUNT}\``
  if (number?.text !== String(expected)) {
    report(
      number ?? row.label,
      number
        ? `\`bar ${number.text}\` should be bar ${expected}`
        : 'the bar has no number',
      right
    )
    return
  }
  const written = count.map((group) => group.text).join(' ')
  if (count.length > 0 && written !== COUNT) {
    const first = count[0] ?? number
    const last = count.at(-1) ?? number
    report(
      { ...first, width: last.column + last.width - first.column },
      'the count over the steps is not right',
      right
    )
  }
}

function readLabel(
  label: Word,
  part: PatternPart,
  report: Report
): string | undefined {
  const rows = Object.keys(ROWS[part])
  if (rows.includes(label.text)) return label.text
  const other = (ROWS[part] === ROWS.drums ? OTHER_DRUMS : OTHER_ROWS)[
    label.text.toLowerCase()
  ]
  const isKnownRow = Object.values(ROWS).some((kinds) =>
    Object.hasOwn(kinds, label.text)
  )
  report(
    label,
    `a pattern for ${part} has no row \`${label.text}\``,
    other !== undefined && rows.includes(other)
      ? `\`${other}\``
      : isKnownRow
        ? `one of ${rows.map((r) => `\`${r}\``).join(', ')}`
        : choices(label.text, rows)
  )
  return
}

/** Holds and slides need a note before them, a slide one after it as well. */
function checkHolds(bars: readonly Bar[], label: string, report: Report): void {
  // A row that could not be read has been reported already.
  if (bars.some((bar) => bar.rows.has(label) && !bar.steps[label])) return
  const all = bars.map((bar) => bar.steps[label] ?? EMPTY_ROW).join('')
  for (const [step, sign] of all.split('').entries()) {
    const row = bars[Math.floor(step / STEPS_PER_BAR)]?.rows.get(label)
    if (!row) continue
    const at = placeOf(row, step % STEPS_PER_BAR)
    const before = all[step - 1]
    if ((sign === '-' || sign === '~') && (!before || '.~'.includes(before))) {
      report(
        at,
        `\`${sign}\` at ${countStep(step)} goes on with a note, but no note is on`,
        'start a note before it, or write `.` for nothing'
      )
    }
    // At the end of the pattern, the next note is its first one.
    if (sign === '~' && !isNote(all[step + 1] ?? all[0])) {
      report(
        at,
        `\`~\` at ${countStep(step)} slides into the next step, but no note starts there`,
        'write `~` right before a note, and `-` for a note that only goes on'
      )
    }
  }
}

function checkMarks(bar: Bar, report: Report): void {
  const notes = bar.steps['notes']
  if (notes === undefined) return
  for (const label of MARK_ROWS) {
    const row = bar.rows.get(label)
    if (!row) continue
    for (const [step, sign] of (bar.steps[label] ?? '').split('').entries()) {
      if (sign === '.' || isNote(notes[step])) continue
      report(
        placeOf(row, step),
        `\`${label}\` has \`${sign}\` at ${countStep(step)}, but no note starts there`,
        `a mark right under the note that it is for: the notes are \`${writeRow('notes', notes)}\``
      )
    }
  }
}

function readBars(
  rows: readonly Row[],
  part: PatternPart,
  report: Report
): Bar[] | undefined {
  const bars: Bar[] = []
  let isRight = true
  const reportHere: Report = (...problem) => {
    isRight = false
    report(...problem)
  }

  for (const row of rows) {
    if (row.label.text === 'bar') {
      readBarLine(row, bars.length + 1, reportHere)
      bars.push({ at: row.label, steps: {}, rows: new Map() })
      continue
    }
    if (bars.length === 0) {
      reportHere(
        row.label,
        `\`${row.label.text}\` comes before the first bar`,
        `put \`${BAR_ONE}\` over it`
      )
      bars.push({ at: row.label, steps: {}, rows: new Map() })
    }
    const label = readLabel(row.label, part, reportHere)
    const bar = bars.at(-1)
    if (label === undefined || !bar) continue
    const first = bar.rows.get(label)
    if (first) {
      reportHere(
        row.label,
        `bar ${bars.length} has two rows \`${label}\`, the first in line ${first.label.line}`,
        `one row for each voice. A new bar starts with \`bar ${bars.length + 1}   ${COUNT}\``
      )
      continue
    }
    bar.rows.set(label, row)
    const kind = ROWS[part][label]
    const steps = kind && readSteps(row, kind, reportHere)
    if (steps !== undefined) bar.steps[label] = steps
  }

  const labels = Object.keys(ROWS[part]).filter((label) =>
    bars.some((bar) => bar.rows.has(label))
  )
  const needed = hasNotes(part)
    ? ['notes']
    : labels.length > 0
      ? labels
      : Object.keys(ROWS[part]).slice(0, 1)
  for (const [index, bar] of bars.entries()) {
    for (const label of needed) {
      if (bar.rows.has(label)) continue
      reportHere(
        bar.at,
        `bar ${index + 1} has no row \`${label}\``,
        `\`${writeRow(label, EMPTY_ROW)}\` if it is silent there`
      )
    }
  }
  for (const label of labels) {
    if (!MARK_ROWS.includes(label)) checkHolds(bars, label, reportHere)
  }
  if (hasNotes(part)) for (const bar of bars) checkMarks(bar, reportHere)
  return isRight ? bars : undefined
}

export function readPattern(
  block: Block,
  name: string,
  report: Report
): Pattern | undefined {
  const rows = block.lines.filter((line): line is Row => !isField(line))
  const fields: Field[] = []
  for (const line of block.lines.filter(isField)) {
    const { key, value } = line
    const isRow = Object.values(ROWS).some((r) => Object.hasOwn(r, key.text))
    if (isRow || (key.text === 'bar' && value.text !== '')) {
      report(
        { ...key, width: key.width + 1 },
        `\`${key.text}:\` has a colon, and a row has none`,
        `\`${key.text.padEnd(8)}${value.text}\``
      )
    } else {
      fields.push(line)
    }
  }
  const found = readFields(fields, ['part', 'in', 'lands', 'note'], report)

  const partField = found.get('part')
  const part = partField?.value.text ?? ''
  if (!isPart(part)) {
    report(
      partField?.value ?? block.start.value,
      partField
        ? `\`${part}\` is not a part`
        : `\`${name}\` does not say its part`,
      partField
        ? choices(part, PATTERN_PARTS)
        : `a line \`part: drums\`, or another of ${PATTERN_PARTS.join(', ')}`
    )
    return
  }

  const pattern: Pattern = { kind: 'pattern', name, part, bars: [] }

  const inField = found.get('in')
  if (hasNotes(part)) {
    const steps = inField?.value.text ?? 'chord'
    if (steps === 'chord' || steps === 'key') {
      pattern.in = steps
    } else if (inField) {
      report(
        inField.value,
        `the notes cannot be steps in \`${steps}\``,
        '`in: chord` for steps of the chord that is on, `in: key` for steps of the scale'
      )
    }
  } else if (inField) {
    report(
      inField.key,
      `a pattern for ${part} has no \`in\``,
      'take the line out'
    )
  }

  const lands = found.get('lands')
  if (lands && part !== 'fill') {
    report(lands.key, 'only a fill can land', 'take the line out')
  } else if (lands) {
    const voice = lands.value.text
    if (isDrumVoice(voice)) {
      pattern.lands = voice
    } else {
      report(
        lands.value,
        `there is no drum \`${voice}\``,
        choices(voice, DRUM_VOICES)
      )
    }
  }

  const note = found.get('note')
  if (note) pattern.note = note.value.text

  if (rows.length === 0) {
    const label = hasNotes(part) ? 'notes' : (Object.keys(ROWS[part])[0] ?? '')
    const steps = (hasNotes(part) ? '1...' : 'x...').repeat(BEATS_PER_BAR)
    report(
      block.start.value,
      `\`${name}\` has no bars`,
      `\`${BAR_ONE}\`, and under it a row for each voice, such as \`${writeRow(label, steps)}\``
    )
    return
  }
  const bars = readBars(rows, part, report)
  if (!bars) return
  pattern.bars = bars.map((bar) => tidyBar(bar.steps, part))
  return pattern
}

/** Put the rows in order, and leave out marks that say nothing. */
export function tidyBar(bar: PatternBar, part: PatternPart): PatternBar {
  const tidy: PatternBar = {}
  for (const label of Object.keys(ROWS[part])) {
    const steps = bar[label]
    if (steps === undefined) continue
    if (MARK_ROWS.includes(label) && steps === EMPTY_ROW) continue
    tidy[label] = steps
  }
  return tidy
}
