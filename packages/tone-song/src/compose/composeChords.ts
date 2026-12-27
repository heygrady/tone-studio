import { type ClipNote, STEPS_PER_BAR } from '@heygrady/tone-midi'
import type { ChordSpan } from '../harmony/layChords.js'
import type { Moods, Pattern } from '../types.js'
import { mayChange, neededDensity, playLoudness } from './moods.js'
import type { Pass } from './phrases.js'
import type { Dice } from './random.js'
import { readRow } from './readRow.js'

/** Chords: one time through a pattern, in steps of the section. */
export function composeChords(
  pattern: Pattern,
  pass: Pass,
  { energy, density, variation }: Moods,
  spans: readonly ChordSpan[],
  dice: Dice
): ClipNote[] {
  const start = pass.from * STEPS_PER_BAR
  const end = pass.to * STEPS_PER_BAR
  const notes: ClipNote[] = []

  for (const { step, length, mark } of readRow(pattern, 'chord')) {
    const from = start + step
    if (from >= end || density < neededDensity(step, mark)) continue
    const isLoose = !pass.isFirst && mayChange(step, mark)
    // A short chord may be left out. A long one would leave a hole.
    if (isLoose && length <= 2 && dice('chords', from) < variation / 5) continue
    const to = Math.min(end, from + length)

    for (const span of spans) {
      if (span.to <= from || span.from >= to) continue
      const at = Math.max(from, span.from)
      for (const note of span.voicing) {
        notes.push({
          step: at,
          length: Math.min(to, span.to) - at,
          note,
          loudness: playLoudness(mark, energy),
        })
      }
    }
  }
  return notes
}
