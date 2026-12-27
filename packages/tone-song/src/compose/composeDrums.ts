import { type ClipNote, STEPS_PER_BAR } from '@heygrady/tone-midi'
import { DRUM_NOTES, type DrumVoice, DRUM_VOICES } from '../drums.js'
import { moodAt } from '../moodAt.js'
import type { BarRange, Pattern, Section } from '../types.js'
import { rankNotes } from './density.js'
import { playLoudness } from './moods.js'
import type { Pass } from './phrases.js'
import { readRow } from './readRow.js'
import { type Hit, turnDrums } from './turns.js'
import type { Change } from './varies.js'

function readHits(pattern: Pattern): Hit[] {
  return DRUM_VOICES.flatMap((voice) =>
    readRow(pattern, voice).map((stroke) => ({ ...stroke, voice }))
  )
}

/** The hits of a pattern that the density of the moment leaves. */
function thin(pattern: Pattern, section: Section, from: number): Hit[] {
  const needs = rankNotes(pattern, DRUM_VOICES)
  return readHits(pattern).filter((hit) => {
    const bar = from + hit.step / STEPS_PER_BAR
    return moodAt(section, 'density', bar) >= needs(hit.voice, hit)
  })
}

function toNote(
  { voice, step, length, mark }: Hit,
  from: number,
  section: Section,
  change = 0
): ClipNote {
  const bar = from + step / STEPS_PER_BAR
  return {
    step: from * STEPS_PER_BAR + step,
    length,
    note: DRUM_NOTES[voice],
    loudness: playLoudness(mark, moodAt(section, 'energy', bar), change),
  }
}

/** One time through a drum pattern, in steps of the section. */
export function composeDrums(
  pattern: Pattern,
  pass: Pass,
  section: Section,
  change: Change | undefined
): ClipNote[] {
  const end = (pass.to - pass.from) * STEPS_PER_BAR
  const hits = thin(pattern, section, pass.from).filter(
    ({ step }) => step < end
  )
  const density = moodAt(section, 'density', pass.from)
  const played = change?.turns
    ? turnDrums(hits, end, density, change.roll)
    : hits
  return played.map((hit) =>
    toNote(hit, pass.from, section, change?.loudness(hit))
  )
}

/**
 * Play a fill at the end of a phrase. The groove goes on until the first hit of the
 * fill, and from there on only the fill plays.
 */
export function addFill(
  groove: readonly ClipNote[],
  fill: Pattern,
  phrase: BarRange,
  section: Section
): ClipNote[] {
  const from = phrase.to - fill.bars.length
  const first = Math.min(...readHits(fill).map(({ step }) => step))
  const start = from * STEPS_PER_BAR + first
  return [
    ...groove
      .filter(({ step }) => step < start)
      .map((note) => ({
        ...note,
        length: Math.min(note.length, start - note.step),
      })),
    ...thin(fill, section, from)
      .map((hit) => toNote(hit, from, section))
      .filter(({ step }) => step >= phrase.from * STEPS_PER_BAR),
  ]
}

/** The hit on the first beat after a fill. */
export function land(
  voice: DrumVoice,
  section: Section,
  bar: number
): ClipNote {
  const hit = { step: 0, length: 4, mark: 'loud', digit: 0, octave: 0 } as const
  return toNote({ ...hit, voice, slides: false }, bar, section)
}
