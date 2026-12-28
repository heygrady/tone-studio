import { NUMERAL_EXAMPLE, readChord } from '../harmony/chord.js'
import { exampleKey, isMode, MODES, readKey } from '../harmony/key.js'
import {
  PROGRESSION_ROLES,
  type Progression,
  type ProgressionRole,
} from '../types.js'
import { type Block, isField } from './lines.js'
import { choices } from './nearest.js'
import type { Report } from './Problem.js'
import { readFields } from './readFields.js'
import { readHarmony } from './readHarmony.js'

const isProgressionRole = (value: string): value is ProgressionRole =>
  (PROGRESSION_ROLES as readonly string[]).includes(value)

export function readProgression(
  block: Block,
  name: string,
  report: Report
): Progression | undefined {
  const found = readFields(
    block.lines.filter(isField),
    ['mode', 'role', 'harmony', 'note'],
    report
  )
  for (const line of block.lines) {
    if (isField(line)) continue
    report(
      line.label,
      'a progression has no rows',
      `the chords in one line, such as \`harmony: ${NUMERAL_EXAMPLE}\``
    )
  }

  const inC = readKey('C major')
  if (inC && readChord(name, inC).chord) {
    report(
      block.start.value,
      `\`${name}\` is a chord, so a sheet could not tell the two apart`,
      `a name such as \`${name}-1\``
    )
  }

  const mode = found.get('mode')
  const harmony = found.get('harmony')
  if (!mode) {
    report(
      block.start.value,
      `\`${name}\` does not say its mode`,
      'a line `mode: minor` or `mode: major`'
    )
  } else if (!isMode(mode.value.text)) {
    report(
      mode.value,
      `\`${mode.value.text}\` is not a mode`,
      choices(mode.value.text, MODES)
    )
  }
  if (!harmony) {
    report(
      block.start.value,
      `\`${name}\` has no chords`,
      `a line such as \`harmony: ${NUMERAL_EXAMPLE}\``
    )
  }
  if (!mode || !isMode(mode.value.text) || !harmony) return

  const roleField = found.get('role')
  if (roleField && !isProgressionRole(roleField.value.text)) {
    report(
      roleField.value,
      `\`${roleField.value.text}\` is not a progression role`,
      choices(roleField.value.text, PROGRESSION_ROLES)
    )
  }
  const bars = readHarmony(harmony.value, exampleKey(mode.value.text), report)
  if (!bars) return
  const progression: Progression = {
    kind: 'progression',
    name,
    mode: mode.value.text,
    harmony: bars,
  }
  if (roleField && isProgressionRole(roleField.value.text)) {
    progression.role = roleField.value.text
  }
  const note = found.get('note')
  if (note) progression.note = note.value.text
  return progression
}
