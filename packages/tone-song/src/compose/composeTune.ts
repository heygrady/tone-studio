import { type ClipNote, STEPS_PER_BAR } from '@heygrady/tone-midi'
import { isStrongBeat } from '@heygrady/tone-rhythm'
import type { Chord } from '../harmony/chord.js'
import type { Key } from '../harmony/key.js'
import type { ChordSpan } from '../harmony/layChords.js'
import type { Moods, Pattern, Section } from '../types.js'
import { mayChange, neededDensity, playLoudness } from './moods.js'
import type { Pass } from './phrases.js'
import { findPitch, intoRange, settle, type TunePart } from './pitch.js'
import type { Dice } from './random.js'
import { readRow, type Stroke } from './readRow.js'

/** A slide is two notes that overlap by this many steps. */
export const SLIDE_OVERLAP = 0.5

/** Another number for a note that varies. */
function varyDigit(
  digit: number,
  part: TunePart,
  steps: 'chord' | 'key',
  chord: Chord,
  up: boolean
): number {
  if (part === 'bass') return digit === 1 ? 8 : 1
  if (steps === 'key') {
    const by = part === 'arp' ? 2 : 1
    const moved = up ? digit + by : digit - by
    return moved < 1 || moved > 9 ? digit : moved
  }
  const ladder = chord.intervals.length > 3 ? [1, 3, 5, 7, 8] : [1, 3, 5, 8]
  const next = up
    ? ladder.find((d) => d > digit)
    : ladder.findLast((d) => d < digit)
  return next ?? (up ? 5 : 3)
}

/** How often a note changes, at a variation of 1. */
const CHANGES: Record<TunePart, number> = {
  bass: 1 / 3,
  arp: 1 / 3,
  lead: 1 / 4,
}

/** Bass, arp or lead: one time through a pattern, in steps of the section. */
export function composeTune(
  part: TunePart,
  pattern: Pattern,
  pass: Pass,
  section: Section,
  spans: readonly ChordSpan[],
  key: Key,
  dice: Dice
): ClipNote[] {
  const { energy, density, variation }: Moods = section.moods
  const start = pass.from * STEPS_PER_BAR
  const end = pass.to * STEPS_PER_BAR
  const steps = pattern.in ?? 'chord'

  // A tune with holes is another tune, so density leaves the lead alone.
  const plays = ({ step, mark }: Stroke): boolean =>
    part === 'lead' || density >= neededDensity(step, mark)
  const strokes = readRow(pattern, 'notes').filter(plays)
  const begins = new Set(strokes.map((stroke) => start + stroke.step))
  const [first] = strokes
  if (first?.step === 0 && pass.to < section.bars) begins.add(end)

  const notes: ClipNote[] = []
  for (const stroke of strokes) {
    const from = start + stroke.step
    if (from >= end) continue
    const to = Math.min(end, from + stroke.length)
    const isLoose = !pass.isFirst && mayChange(stroke.step, stroke.mark)
    const changes =
      isLoose && dice(part, from, 'change') < variation * CHANGES[part]
    const loudness = playLoudness(
      stroke.mark,
      energy,
      isLoose ? (dice(part, from, 'loudness') - 0.5) * 16 * variation : 0
    )
    const isHeld = isStrongBeat(stroke.step) || stroke.length > 1

    let last: ClipNote | undefined
    for (const span of spans) {
      if (span.to <= from || span.from >= to) continue
      const { chord } = span
      const digit = changes
        ? varyDigit(
            stroke.digit,
            part,
            steps,
            chord,
            dice(part, from, 'up') < 0.5
          )
        : stroke.digit
      // A held note of a tune stays where it is, as long as it fits the next chord.
      const wanted =
        last && (part === 'lead' || steps === 'key')
          ? last.note
          : findPitch({ digit, octave: stroke.octave }, part, steps, chord, key)
      const note = isHeld ? intoRange(settle(wanted, chord, key), part) : wanted
      const until = Math.min(to, span.to)
      if (last?.note === note) {
        last.length = until - last.step
      } else {
        const step = Math.max(from, span.from)
        last = { step, length: until - step, note, loudness }
        notes.push(last)
      }
    }
    if (last && stroke.slides && begins.has(to)) last.length += SLIDE_OVERLAP
  }
  return notes
}
