import { type ClipNote, STEPS_PER_BAR } from '@heygrady/tone-midi'
import { DRUM_NOTES, type DrumVoice, DRUM_VOICES } from '../drums.js'
import type { Moods, Pattern } from '../types.js'
import { mayChange, neededDensity, playLoudness } from './moods.js'
import type { Pass, Phrase } from './phrases.js'
import type { Dice } from './random.js'
import { readRow, type Stroke } from './readRow.js'

/** Drums that get extra soft hits between the others, and how rarely. */
const GHOSTS: Partial<Record<DrumVoice, number>> = { hat: 12, snare: 20 }

function voicesOf(pattern: Pattern): DrumVoice[] {
  return DRUM_VOICES.filter((voice) =>
    pattern.bars.some((bar) => bar[voice] !== undefined)
  )
}

function toNote(
  voice: DrumVoice,
  stroke: Pick<Stroke, 'step' | 'length' | 'mark'>,
  start: number,
  energy: number,
  change = 0
): ClipNote {
  return {
    step: start + stroke.step,
    length: stroke.length,
    note: DRUM_NOTES[voice],
    loudness: playLoudness(stroke.mark, energy, change),
  }
}

/** One time through a drum pattern, in steps of the section. */
export function composeDrums(
  pattern: Pattern,
  pass: Pass,
  { energy, density, variation }: Moods,
  dice: Dice
): ClipNote[] {
  const start = pass.from * STEPS_PER_BAR
  const steps = (pass.to - pass.from) * STEPS_PER_BAR
  const notes: ClipNote[] = []

  const rows = new Map(
    voicesOf(pattern).map((voice) => [voice, readRow(pattern, voice)])
  )
  const isHit = (voice: DrumVoice, step: number): boolean =>
    rows.get(voice)?.some((s) => step >= s.step && step < s.step + s.length) ??
    false

  for (const [voice, strokes] of rows) {
    for (const stroke of strokes) {
      const { step, mark } = stroke
      if (step >= steps || density < neededDensity(step, mark)) continue
      const isLoose = !pass.isFirst && mayChange(step, mark)
      // The kick is what everything else leans on, so it never leaves.
      if (
        isLoose &&
        voice !== 'kick' &&
        dice(voice, start + step, 'rest') < variation / 5
      ) {
        continue
      }
      const change = isLoose
        ? (dice(voice, start + step, 'loudness') - 0.5) * 16 * variation
        : 0
      notes.push(toNote(voice, stroke, start, energy, change))
    }

    const rarity = GHOSTS[voice]
    if (rarity === undefined || pass.isFirst) continue
    if (density < neededDensity(1, 'soft')) continue
    for (let step = 1; step < steps; step += 2) {
      if (isHit(voice, step) || (voice === 'hat' && isHit('open', step))) {
        continue
      }
      if (dice(voice, start + step, 'ghost') >= variation / rarity) continue
      notes.push(
        toNote(voice, { step, length: 1, mark: 'soft' }, start, energy)
      )
    }
  }
  return notes
}

/**
 * Play a fill at the end of a phrase. The groove goes on until the first hit of the
 * fill, and from there on only the fill plays.
 */
export function addFill(
  groove: readonly ClipNote[],
  fill: Pattern,
  phrase: Phrase,
  { energy, density }: Moods
): ClipNote[] {
  const start = (phrase.to - fill.bars.length) * STEPS_PER_BAR
  const strokes = voicesOf(fill).flatMap((voice) =>
    readRow(fill, voice).map((stroke) => ({ voice, stroke }))
  )
  const from = start + Math.min(...strokes.map(({ stroke }) => stroke.step))
  return [
    ...groove
      .filter((note) => note.step < from)
      .map((note) => ({
        ...note,
        length: Math.min(note.length, from - note.step),
      })),
    ...strokes
      .filter(
        ({ stroke }) =>
          start + stroke.step >= phrase.from * STEPS_PER_BAR &&
          density >= neededDensity(stroke.step, stroke.mark)
      )
      .map(({ voice, stroke }) => toNote(voice, stroke, start, energy)),
  ]
}

/** The hit on the first beat after a fill. */
export function land(voice: DrumVoice, step: number, energy: number): ClipNote {
  return toNote(voice, { step: 0, length: 4, mark: 'loud' }, step, energy)
}
