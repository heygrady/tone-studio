import { STEPS_PER_BAR } from '@heygrady/tone-midi'
import { isStrongBeat } from '@heygrady/tone-rhythm'
import { moodAt } from '../moodAt.js'
import type { PatternPart, Section } from '../types.js'
import { shareOfChanges } from './moods.js'
import type { Pass } from './phrases.js'
import type { Dice } from './random.js'
import type { Stroke } from './readRow.js'
import type { Roll } from './turns.js'

/** How one repeat of a pattern is different from the first time. */
export interface Change {
  /** Whether its second half does something else */
  turns: boolean
  roll: Roll
  /** A little louder or softer. Notes on a beat and loud notes stay */
  loudness: (stroke: Stroke) => number
}

/** What the seed does to a repeat. The first time through, there is nothing. */
export function findChange(
  part: PatternPart,
  pass: Pass,
  section: Section,
  dice: Dice
): Change | undefined {
  const variation = moodAt(section, 'variation', pass.from)
  if (!pass.isRepeat || variation === 0) return
  const start = pass.from * STEPS_PER_BAR
  return {
    turns: dice(part, pass.from, 'turns') < shareOfChanges(variation),
    roll: (what) => dice(part, pass.from, what),
    loudness: ({ step, mark }) =>
      isStrongBeat(step) || mark === 'loud'
        ? 0
        : (dice(part, start + step, 'loudness') - 0.5) * 16 * variation,
  }
}
