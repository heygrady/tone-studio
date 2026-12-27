import { STEPS_PER_BAR } from '@heygrady/tone-midi'
import type { Key } from '../harmony/key.js'
import { type ChordSpan, layChords } from '../harmony/layChords.js'
import { INVERSIONS, leadOver, voiceChords } from '../harmony/voiceChords.js'
import { moodAt } from '../moodAt.js'
import type { Library, Section, Seed, SongSheet } from '../types.js'
import { findNext, type Spot } from './findBar.js'
import { shareOfChanges } from './moods.js'
import { makeDice } from './random.js'

/** A chord, and the notes with which the chord part plays it. */
export interface VoicedSpan extends ChordSpan {
  voicing: number[]
}

/** The seed plays some rounds of the harmony in another inversion. */
function pickInversion(section: Section, bar: number, spot: Spot, seed: Seed) {
  const dice = makeDice(seed, section.name, spot.round)
  const share = shareOfChanges(moodAt(section, 'variation', bar))
  return dice('chords', bar, 'turn') < share
    ? 1 + Math.floor(dice('chords', bar, 'inversion') * (INVERSIONS - 1))
    : 0
}

interface Round {
  spans: ChordSpan[]
  voicings: number[][]
}

/**
 * The chords of a section with their notes.
 *
 * Every time through the harmony is voiced as a loop, so the same chords sound the
 * same. Where something else follows, another inversion, richer chords or the next
 * section, the last chords lead over to it. So a section depends on the start of the
 * next one, and on nothing else.
 */
export function voiceSection(
  sheet: SongSheet,
  spot: Spot,
  key: Key,
  library: Library,
  seed: Seed
): VoicedSpan[] {
  const listRounds = (at: Spot): Round[] => {
    const spans = layChords(at.section, key, library)
    return [...Map.groupBy(spans, (span) => span.round).values()].map(
      (round) => {
        const bar = (round[0]?.from ?? 0) / STEPS_PER_BAR
        const inversion = pickInversion(at.section, bar, at, seed)
        const chords = round.map(({ chord }) => chord)
        return { spans: round, voicings: voiceChords(chords, inversion) }
      }
    )
  }

  const rounds = listRounds(spot)
  const after = findNext(sheet, spot)
  const [following] = after ? listRounds(after) : []
  return rounds.flatMap(({ spans, voicings }, index) => {
    const next = (rounds[index + 1] ?? following)?.voicings
    const [first] = next ?? []
    // The loop leads back to its own first chord already.
    const isLoop = first?.join() === voicings[0]?.join()
    const led =
      first && !isLoop
        ? leadOver(
            spans.map(({ chord }) => chord),
            voicings,
            first
          )
        : voicings
    return spans.map((span, i) => ({ ...span, voicing: led[i] ?? [] }))
  })
}
