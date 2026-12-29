import { type ClipNote, STEPS_PER_BAR } from '@heygrady/tone-midi'
import { isStrongBeat } from '@heygrady/tone-rhythm'
import type { Key } from '../harmony/key.js'
import type { ChordSpan } from '../harmony/layChords.js'
import { moodAt } from '../moodAt.js'
import type { BarRange, Pattern, Section } from '../types.js'
import { rankNotes } from './density.js'
import { playLoudness } from './moods.js'
import type { Pass } from './phrases.js'
import { findPitch, intoRange, settle, type TunePart } from './pitch.js'
import { readRow } from './readRow.js'
import { turnTune } from './turns.js'
import type { Change } from './varies.js'

/** A slide is two notes that overlap by this many steps. */
export const SLIDE_OVERLAP = 0.5

/** Bass, arp or lead: one time through a pattern, in steps of the section. */
/**
 * Finalize `arp` note articulations (`staccato` / `accent`) from final
 * loudness values so lead-ducked arp notes never retain stale `'accent'` tags.
 */
export function applyArpArticulation(notes: readonly ClipNote[]): ClipNote[] {
  return notes.map((note) => {
    if (note.length === 1 && note.loudness < 88) {
      return { ...note, articulation: 'staccato' as const }
    }
    if (note.loudness >= 88) {
      return { ...note, articulation: 'accent' as const }
    }
    if (note.articulation !== undefined) {
      const { articulation: _, ...rest } = note
      return rest
    }
    return note
  })
}

export function composeTune(
  part: TunePart,
  pattern: Pattern,
  pass: Pass,
  section: Section,
  heard: BarRange,
  spans: readonly ChordSpan[],
  key: Key,
  change: Change | undefined,
  expressive = false
): ClipNote[] {
  const start = pass.from * STEPS_PER_BAR
  const end = pass.to * STEPS_PER_BAR
  const steps = pattern.in ?? 'chord'

  const needs = rankNotes(pattern, ['notes'])
  const written = readRow(pattern, 'notes').filter((stroke) => {
    if (start + stroke.step >= end) return false
    // A tune with holes is another tune, so density leaves the lead alone.
    if (part === 'lead') return true
    const bar = pass.from + stroke.step / STEPS_PER_BAR
    return moodAt(section, 'density', bar) >= needs('notes', stroke)
  })
  const strokes = change?.turns
    ? turnTune(part, steps, written, end - start, change.roll)
    : written

  const begins = new Set(strokes.map((stroke) => start + stroke.step))
  const [first] = strokes
  if (first?.step === 0 && pass.to < heard.to) begins.add(end)

  const notes: ClipNote[] = []
  for (const stroke of strokes) {
    // A layer that comes in while a note is held plays the rest of it.
    const from = Math.max(start + stroke.step, heard.from * STEPS_PER_BAR)
    const until = start + stroke.step + stroke.length
    const to = Math.min(end, until, heard.to * STEPS_PER_BAR)
    if (from >= to) continue
    const isHeld = isStrongBeat(stroke.step) || stroke.length > 1

    let last: ClipNote | undefined
    for (const span of spans) {
      if (span.to <= from || span.from >= to) continue
      const { chord } = span
      // A held note of a tune stays where it is, as long as it fits the next chord.
      const wanted =
        last && (part === 'lead' || steps === 'key')
          ? last.note
          : findPitch(stroke, part, steps, chord, key)
      const note = isHeld ? intoRange(settle(wanted, chord, key), part) : wanted
      const stop = Math.min(to, span.to)
      if (last?.note === note) {
        last.length = stop - last.step
      } else {
        const step = Math.max(from, span.from)
        const energy = moodAt(section, 'energy', step / STEPS_PER_BAR)
        const loudness = playLoudness(
          stroke.mark,
          energy,
          change?.loudness(stroke)
        )
        last = { step, length: stop - step, note, loudness }
        notes.push(last)
      }
    }
    if (last && stroke.slides && begins.has(to)) last.length += SLIDE_OVERLAP
  }
  if ((part === 'lead' || part === 'bass') && notes.length > 1) {
    // Tag connected stepwise slurs (plus octave slides for bass) so the sequencer
    // emits overlapping on-before-off and mono synths perform fingered portamento.
    for (let i = 0; i < notes.length - 1; i++) {
      const current = notes[i]
      const next = notes[i + 1]
      if (current === undefined || next === undefined) continue
      const interval = Math.abs(next.note - current.note)
      const isSlideInterval =
        (interval >= 1 && interval <= 5) || (part === 'bass' && interval === 12)
      const isSlideTarget = part === 'bass' || next.length >= 4
      if (
        Math.floor(current.step / STEPS_PER_BAR) ===
          Math.floor(next.step / STEPS_PER_BAR) &&
        next.step === current.step + current.length &&
        isSlideInterval &&
        isSlideTarget
      ) {
        current.legato = true
      }
    }
  }
  if (expressive && part === 'bass') {
    for (const note of notes) {
      if (note.length === 1 && note.step % 4 !== 0) {
        note.articulation = 'staccato'
      } else if (note.step % STEPS_PER_BAR === 0 && note.loudness >= 88) {
        note.articulation = 'accent'
      }
    }
  }
  if (expressive && part === 'arp') {
    const isDenseRun = notes.length >= 10
    for (const note of notes) {
      if (isDenseRun && note.step % 3 === 0) {
        note.loudness = Math.min(127, note.loudness + 5)
      }
      if (note.length === 1 && note.loudness < 88) {
        note.articulation = 'staccato'
      } else if (note.loudness >= 88) {
        note.articulation = 'accent'
      }
    }
  }
  return notes
}
