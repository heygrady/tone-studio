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

/**
 * Apply voice-weighted chord dynamics to simultaneous chord clusters:
 * top voice `+5` (capped at `120`), inner voices `-5` (floored at `40`),
 * bottom voice untouched. Safe to run after `interlockChordsUnderLead` so the
 * actual highest sounding pitch always gets the top-voice presence.
 */
export function applyChordVoiceWeighting(
  notes: readonly ClipNote[]
): ClipNote[] {
  if (notes.length < 3) return [...notes]
  const byStep = new Map<number, number[]>()
  for (let i = 0; i < notes.length; i++) {
    const n = notes[i]
    if (!n) continue
    const list = byStep.get(n.step)
    if (list) list.push(i)
    else byStep.set(n.step, [i])
  }
  const out = [...notes]
  for (const indices of byStep.values()) {
    if (indices.length < 3) continue
    const sorted = [...indices].toSorted(
      (a, b) => (out[a]?.note ?? 0) - (out[b]?.note ?? 0)
    )
    const count = sorted.length
    for (let rank = 0; rank < count; rank++) {
      const idx = sorted[rank]
      if (idx === undefined) continue
      const note = out[idx]
      if (!note) continue
      let loudness = note.loudness
      if (rank === count - 1) loudness = Math.min(120, loudness + 5)
      else if (rank > 0) loudness = Math.max(40, loudness - 5)
      if (loudness !== note.loudness) out[idx] = { ...note, loudness }
    }
  }
  return out
}

/** Chords: one time through a pattern, in steps of the section. */
export function composeChords(
  pattern: Pattern,
  pass: Pass,
  section: Section,
  heard: BarRange,
  spans: readonly VoicedSpan[],
  change: Change | undefined,
  voiceWeight = false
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
      const baseLoudness = playLoudness(mark, energy)
      const count = span.voicing.length
      const sorted = voiceWeight
        ? [...span.voicing].toSorted((a, b) => a - b)
        : span.voicing
      last = {
        voicing,
        notes: sorted.map((note, idx) => {
          let loudness = baseLoudness
          if (voiceWeight && count >= 3) {
            if (idx === count - 1) loudness = Math.min(120, baseLoudness + 5)
            else if (idx > 0) loudness = Math.max(40, baseLoudness - 5)
          }
          return {
            step: at,
            length: until - at,
            note,
            loudness,
          }
        }),
      }
      notes.push(...last.notes)
    }
  }
  return notes
}
