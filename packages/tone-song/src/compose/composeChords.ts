import { type ClipNote, STEPS_PER_BAR } from '@heygrady/tone-midi'
import { moodAt } from '../moodAt.js'
import type { BarRange, Pattern, Section } from '../types.js'
import { rankNotes } from './density.js'
import { playLoudness } from './moods.js'
import type { Pass } from './phrases.js'
import { readRow } from './readRow.js'
import { turnChords } from './turns.js'
import type { Change } from './varies.js'
import type { VoicedSpan } from './voiceSection.js'

/** Chords: one time through a pattern, in steps of the section. */
export function composeChords(
  pattern: Pattern,
  pass: Pass,
  section: Section,
  heard: BarRange,
  spans: readonly VoicedSpan[],
  change: Change | undefined
): ClipNote[] {
  const start = pass.from * STEPS_PER_BAR
  const end = pass.to * STEPS_PER_BAR
  const needs = rankNotes(pattern, ['chord'])
  const strokes = readRow(pattern, 'chord').filter(
    (stroke) =>
      start + stroke.step < end &&
      moodAt(section, 'density', pass.from + stroke.step / STEPS_PER_BAR) >=
        needs('chord', stroke)
  )
  const played = change?.turns
    ? turnChords(strokes, end - start, change.roll)
    : strokes

  const notes: ClipNote[] = []
  for (const { step, length, mark } of played) {
    const from = Math.max(start + step, heard.from * STEPS_PER_BAR)
    const to = Math.min(end, start + step + length, heard.to * STEPS_PER_BAR)
    let last: { voicing: string; notes: ClipNote[] } | undefined
    for (const span of spans) {
      if (span.to <= from || span.from >= to) continue
      const at = Math.max(from, span.from)
      const until = Math.min(to, span.to)
      const voicing = span.voicing.join()
      if (last?.voicing === voicing) {
        for (const note of last.notes) note.length = until - note.step
        continue
      }
      const energy = moodAt(section, 'energy', at / STEPS_PER_BAR)
      last = {
        voicing,
        notes: span.voicing.map((note) => ({
          step: at,
          length: until - at,
          note,
          loudness: playLoudness(mark, energy),
        })),
      }
      notes.push(...last.notes)
    }
  }
  return notes
}
