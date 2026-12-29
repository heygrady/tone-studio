import { STEPS_PER_BAR } from '@heygrady/tone-midi'
import { findProgression } from '../makeLibrary.js'
import { moodAt } from '../moodAt.js'
import type { ChordBars, Library, Section, SongSheet } from '../types.js'
import { addTension, type Chord, readChord } from './chord.js'
import type { Key } from './key.js'

/** A chord from one step of a section to another. */
export interface ChordSpan {
  chord: Chord
  from: number
  to: number
  /** Which time through the harmony of the section it belongs to, from 0 */
  round: number
}

function findHarmony(
  section: Section,
  library: Library,
  sheet?: Pick<SongSheet, 'progressions'>
): ChordBars {
  if (typeof section.harmony !== 'string') return section.harmony
  const progression = findProgression(library, section.harmony, sheet)
  if (progression) return progression.harmony
  throw new Error(
    `Section "${section.name}": there is no progression "${section.harmony}" in the library`
  )
}

function isSame(a: Chord, b: Chord): boolean {
  return a.root === b.root && a.intervals.join() === b.intervals.join()
}

/** The chords of a section, from its first step to its last. */
export function layChords(
  section: Section,
  key: Key,
  library: Library,
  sheet?: Pick<SongSheet, 'progressions'>
): ChordSpan[] {
  const harmony = findHarmony(section, library, sheet)
  if (harmony.length === 0) {
    throw new Error(`Section "${section.name}" has no chords`)
  }
  const spans: ChordSpan[] = []
  for (let bar = 0; bar < section.bars; bar++) {
    const numerals = harmony[bar % harmony.length] ?? []
    const round = Math.floor(bar / harmony.length)
    for (const [index, numeral] of numerals.entries()) {
      const { chord: plain } = readChord(numeral, key)
      if (!plain) {
        throw new Error(
          `Section "${section.name}": "${numeral}" is not a chord in ${key.tonic} ${key.mode}`
        )
      }
      const place = bar + index / numerals.length
      const chord = addTension(plain, key, moodAt(section, 'tension', place))
      const from = place * STEPS_PER_BAR
      const to = from + STEPS_PER_BAR / numerals.length
      // A chord that is written again just goes on.
      const last = spans.at(-1)
      if (last?.round === round && isSame(last.chord, chord)) last.to = to
      else spans.push({ chord, from, to, round })
    }
  }
  if (section.harmonicPush) {
    for (let i = 1; i < spans.length; i++) {
      const prev = spans[i - 1]
      const curr = spans[i]
      if (!prev || !curr) continue
      const mod = curr.from % 64
      if ((mod === 16 || mod === 48) && prev.to - prev.from >= 8) {
        const shifted = Math.max(0, curr.from - 2)
        if (shifted > prev.from) {
          prev.to = shifted
          curr.from = shifted
        }
      }
    }
  }
  return spans
}
