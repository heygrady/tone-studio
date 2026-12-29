import { NOTE_NAMES, STEPS_PER_BAR } from '@heygrady/tone-midi'
import { type Chord } from '../harmony/chord.js'
import { effectiveSectionKey } from '../harmony/key.js'
import { type ChordSpan, layChords } from '../harmony/layChords.js'
import { INVERSIONS, leadOver, voiceChords } from '../harmony/voiceChords.js'
import { moodAt } from '../moodAt.js'
import type { Library } from '../types.js'
import type { Place } from './findBar.js'
import { shareOfChanges } from './moods.js'
import { makeDice } from './random.js'

/** A chord, and the notes with which the chord part plays it. */
export interface VoicedSpan extends ChordSpan {
  voicing: number[]
}

/** The seed plays some rounds of the harmony in another inversion. */
function pickInversion({ section, round, seed }: Place, bar: number): number {
  const dice = makeDice(seed, section.name, round)
  const share = shareOfChanges(moodAt(section, 'variation', bar))
  return dice('chords', bar, 'turn') < share
    ? 1 + Math.floor(dice('chords', bar, 'inversion') * (INVERSIONS - 1))
    : 0
}

interface Round {
  spans: ChordSpan[]
  voicings: number[][]
}

/** Styles that prefer soft modal pivots (`V7sus4` / `bVII`) over a hard `V7` on cross-key transitions. */
const MODAL_PIVOT_STYLES = new Set(['ambient', 'dreamwave', 'starlight'])

/**
 * Replace the final bar of a chord span list with a 1-bar pivot chord targeting
 * the incoming key's tonic: `V7sus4` or `bVII` for modal/ambient styles, or
 * classic dominant seventh (`V7`) for driving styles.
 */
function withTurnaroundBridge(
  spans: readonly ChordSpan[],
  targetRoot: number,
  endStep: number,
  fromStyle: string
): ChordSpan[] {
  const bridgeFrom = endStep - STEPS_PER_BAR
  if (bridgeFrom < 0 || spans.length === 0) return [...spans]
  let bridgeChord: Chord
  if (MODAL_PIVOT_STYLES.has(fromStyle)) {
    if (fromStyle === 'ambient') {
      const bViiRoot = (targetRoot + 10) % 12
      bridgeChord = {
        numeral: 'bVII',
        name: `${NOTE_NAMES[bViiRoot] ?? 'Bb'}`,
        root: bViiRoot,
        intervals: [0, 4, 7],
      }
    } else {
      const dominantRoot = (targetRoot + 7) % 12
      bridgeChord = {
        numeral: 'V7sus4',
        name: `${NOTE_NAMES[dominantRoot] ?? 'G'}7sus4`,
        root: dominantRoot,
        intervals: [0, 5, 7, 10],
      }
    }
  } else {
    const dominantRoot = (targetRoot + 7) % 12
    bridgeChord = {
      numeral: 'V7',
      name: `${NOTE_NAMES[dominantRoot] ?? 'C'}7`,
      root: dominantRoot,
      intervals: [0, 4, 7, 10],
    }
  }
  const kept: ChordSpan[] = []
  for (const span of spans) {
    if (span.from >= bridgeFrom) continue
    if (span.to > bridgeFrom) {
      kept.push({ ...span, to: bridgeFrom })
    } else {
      kept.push(span)
    }
  }
  const round = kept.at(-1)?.round ?? spans[0]?.round ?? 0
  kept.push({ chord: bridgeChord, from: bridgeFrom, to: endStep, round })
  return kept
}

/**
 * The chords of a section with their notes.
 *
 * Every time through the harmony is voiced as a loop, so the same chords sound the
 * same. Where something else follows, another inversion, richer chords or the next
 * section, the last chords lead over to it. So a section depends on the start of the
 * next one, and on nothing else.
 *
 * @param after - The first bar of the next section
 * @param limitBars - Stop the section early at this bar (used when a transition cuts mid-section)
 * @param bridgeCrossKey - Insert a 1-bar `V7` turnaround before a cross-key dynamic transition
 */
export function voiceSection(
  place: Place,
  after: Place | undefined,
  library: Library,
  limitBars?: number,
  bridgeCrossKey = false
): VoicedSpan[] {
  const listRounds = (
    at: Place,
    limit?: number,
    bridgeTarget?: Place
  ): Round[] => {
    const allSpans = layChords(
      at.section,
      effectiveSectionKey(at.sheet, at.section),
      library,
      at.sheet
    )
    const maxStep = limit !== undefined ? limit * STEPS_PER_BAR : undefined
    let spans =
      maxStep !== undefined
        ? allSpans.filter((span) => span.from < maxStep)
        : allSpans

    if (bridgeTarget) {
      const fromKey = effectiveSectionKey(at.sheet, at.section)
      const toKey = effectiveSectionKey(
        bridgeTarget.sheet,
        bridgeTarget.section
      )
      if (fromKey.root !== toKey.root || fromKey.mode !== toKey.mode) {
        const endStep = maxStep ?? at.section.bars * STEPS_PER_BAR
        spans = withTurnaroundBridge(spans, toKey.root, endStep, at.sheet.style)
      }
    }

    return [...Map.groupBy(spans, (span) => span.round).values()].map(
      (round) => {
        const bar = Math.floor((round[0]?.from ?? 0) / STEPS_PER_BAR)
        const chords = round.map(({ chord }) => chord)
        const voicings = voiceChords(chords, pickInversion(at, bar))
        return { spans: round, voicings }
      }
    )
  }

  const rounds = listRounds(
    place,
    limitBars,
    bridgeCrossKey ? after : undefined
  )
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
