import { isEighthNote, isStrongBeat } from '@heygrady/tone-rhythm'
import type { Pattern } from '../types.js'
import { readRow, type Stroke } from './readRow.js'

/** Steps of a beat, from the one that carries the most to the one that is missed least. */
const IN_BEAT = [0, 2, 3, 1]

/** Beats in which a note comes back first: the ends of the half bars, then the others. */
const BEATS = [3, 1, 2, 0]

function rankOf({ step, mark }: Stroke): number {
  const kind = mark === 'soft' ? 2 : isEighthNote(step) ? 0 : 1
  const beat = Math.floor((step % 16) / 4)
  return kind * 100 + IN_BEAT.indexOf(step % 4) * 10 + BEATS.indexOf(beat)
}

export type Needs = (label: string, stroke: Stroke) => number

/**
 * How dense the music has to be for each note of a pattern.
 *
 * Notes on a beat and loud notes always play. The others come in one after the other
 * as the density rises, evenly from 0 to 1: first the eighths between the beats, then
 * the sixteenths, and the soft notes last. So at 0.5, half of them play.
 *
 * @param labels - The rows that have notes, the most important one first
 */
export function rankNotes(pattern: Pattern, labels: readonly string[]): Needs {
  const id = (label: string, step: number): string => `${label}/${step}`
  const optional = labels
    .flatMap((label, row) =>
      readRow(pattern, label).map((stroke) => ({ label, row, stroke }))
    )
    .filter(
      ({ stroke }) => !isStrongBeat(stroke.step) && stroke.mark !== 'loud'
    )
    .toSorted(
      (a, b) =>
        rankOf(a.stroke) - rankOf(b.stroke) ||
        a.row - b.row ||
        a.stroke.step - b.stroke.step
    )
  const needed = new Map(
    optional.map(({ label, stroke }, index) => [
      id(label, stroke.step),
      (index + 0.5) / optional.length,
    ])
  )
  return (label, { step }) => needed.get(id(label, step)) ?? 0
}
