import {
  type ClipNote,
  DRUM_NOTES,
  DRUM_VOICES,
  type DrumVoice,
  STEPS_PER_BAR,
} from '@heygrady/tone-midi'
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

const CONTOUR_VOICES = new Set<DrumVoice>(['hat', 'shaker', 'tamb'])

/** Natural hi-hat / percussion velocity contour: lift downbeats, soften off-16ths. */
function shapeVelocity(
  voice: DrumVoice,
  step: number,
  loudness: number
): number {
  if (!CONTOUR_VOICES.has(voice)) return loudness
  const mod4 = step % 4
  if (mod4 === 0) return Math.min(127, loudness + 6)
  if (step % 2 === 1) return Math.max(18, loudness - 10)
  return loudness
}

function toNote(
  { voice, step, length, mark }: Hit,
  from: number,
  section: Section,
  change = 0,
  contour = false
): ClipNote {
  const bar = from + step / STEPS_PER_BAR
  const raw = playLoudness(mark, moodAt(section, 'energy', bar), change)
  return {
    step: from * STEPS_PER_BAR + step,
    length,
    note: DRUM_NOTES[voice],
    loudness: contour ? shapeVelocity(voice, step, raw) : raw,
  }
}

/**
 * Generate an accelerating 8th -> 16th snare/tom crescendo build across a single
 * bar (typically the final bar before a drop in a `build` / `pre-chorus` section).
 */
export function buildPreDropRoll(barInSection: number): ClipNote[] {
  const barStart = barInSection * STEPS_PER_BAR
  const steps = [0, 2, 4, 6, 8, 9, 10, 11, 12, 13, 14, 15]
  return steps.map((offset, index) => {
    const progress = index / (steps.length - 1)
    const note =
      offset >= 14
        ? DRUM_NOTES.tomlo
        : offset >= 12
          ? DRUM_NOTES.tommid
          : DRUM_NOTES.snare
    const loudness = Math.round(52 + progress * 64)
    return {
      step: barStart + offset,
      length: offset < 8 ? 2 : 1,
      note,
      loudness,
    }
  })
}

/** One time through a drum pattern, in steps of the section. */
export function composeDrums(
  pattern: Pattern,
  pass: Pass,
  section: Section,
  change: Change | undefined,
  contour = false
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
    toNote(hit, pass.from, section, change?.loudness(hit), contour)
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
  section: Section,
  contour = false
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
      .map((hit) => toNote(hit, from, section, 0, contour))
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
