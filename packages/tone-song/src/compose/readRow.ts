import { STEPS_PER_BAR } from '@heygrady/tone-midi'
import { EMPTY_ROW, isNote } from '../format/signs.js'
import type { Pattern } from '../types.js'
import type { Mark } from './moods.js'

/** A note of a pattern, before anybody knows the chord. */
export interface Stroke {
  /** Steps from the start of the pattern */
  step: number
  length: number
  mark: Mark
  /** The number in the pattern, or 0 for drums and chords */
  digit: number
  /** How many octaves up, or down if it is negative */
  octave: number
  /** Whether it slides into the next note */
  slides: boolean
}

const HIT_MARKS: Partial<Record<string, Mark>> = { X: 'loud', o: 'soft' }

/** The notes of one row, through all bars of the pattern. */
export function readRow(pattern: Pattern, label: string): Stroke[] {
  const rowOf = (name: string): string =>
    pattern.bars.map((bar) => bar[name] ?? EMPTY_ROW).join('')
  const row = rowOf(label)
  const hasMarks = label === 'notes'
  const loud = hasMarks ? rowOf('loud') : row
  const octaves = hasMarks ? rowOf('octave') : ''

  const strokes: Stroke[] = []
  for (const [step, sign] of row.split('').entries()) {
    if (!isNote(sign)) continue
    let end = step + 1
    while (row[end] === '-') end++
    const slides = row[end] === '~'
    if (slides) end++
    strokes.push({
      step,
      length: end - step,
      mark: HIT_MARKS[loud[step] ?? ''] ?? 'normal',
      digit: hasMarks ? Number(sign) : 0,
      octave: octaves[step] === '^' ? 1 : octaves[step] === 'v' ? -1 : 0,
      slides,
    })
  }
  return strokes
}

export function patternSteps(pattern: Pattern): number {
  return pattern.bars.length * STEPS_PER_BAR
}
