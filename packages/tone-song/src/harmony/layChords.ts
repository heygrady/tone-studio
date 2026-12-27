import { STEPS_PER_BAR } from '@heygrady/tone-midi'
import { findProgression } from '../makeLibrary.js'
import type { ChordBars, Library, Section } from '../types.js'
import { addTension, type Chord, readChord } from './chord.js'
import type { Key } from './key.js'
import { voiceChords } from './voiceChords.js'

/** A chord from one step of a section to another. */
export interface ChordSpan {
  chord: Chord
  /** The notes with which the chord part plays it */
  voicing: number[]
  from: number
  to: number
}

function findHarmony(section: Section, library: Library): ChordBars {
  if (typeof section.harmony !== 'string') return section.harmony
  const progression = findProgression(library, section.harmony)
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
  library: Library
): ChordSpan[] {
  // One round of the harmony. A chord that is written again just goes on.
  const round: { chord: Chord; length: number }[] = []
  for (const bar of findHarmony(section, library)) {
    for (const numeral of bar) {
      const { chord } = readChord(numeral, key)
      if (!chord) {
        throw new Error(
          `Section "${section.name}": "${numeral}" is not a chord in ${key.tonic} ${key.mode}`
        )
      }
      const played = addTension(chord, key, section.moods.tension)
      const length = STEPS_PER_BAR / bar.length
      const last = round.at(-1)
      if (last && isSame(last.chord, played)) last.length += length
      else round.push({ chord: played, length })
    }
  }
  if (round.length === 0) {
    throw new Error(`Section "${section.name}" has no chords`)
  }

  const voicings = voiceChords(round.map(({ chord }) => chord))
  const spans: ChordSpan[] = []
  const end = section.bars * STEPS_PER_BAR
  let from = 0
  while (from < end) {
    for (const [index, { chord, length }] of round.entries()) {
      if (from >= end) break
      const to = Math.min(end, from + length)
      const voicing = voicings[index] ?? []
      const last = spans.at(-1)
      if (last && last.voicing === voicing) last.to = to
      else spans.push({ chord, voicing, from, to })
      from = to
    }
  }
  return spans
}
