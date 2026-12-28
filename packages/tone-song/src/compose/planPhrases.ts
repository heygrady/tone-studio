import { moodAt } from '../moodAt.js'
import {
  type BarRange,
  type Library,
  type Moods,
  PATTERN_PARTS,
  type PatternPart,
} from '../types.js'
import type { DjTransitionStyle, TransitionEffectInfo } from './effects.js'
import type { FindPlace, Place } from './findBar.js'
import { setMoods } from './moods.js'
import { barsOf, findPhrase } from './phrases.js'
import { makeDice } from './random.js'
import { type VoicedSpan, voiceSection } from './voiceSection.js'

/** The pattern that a layer plays in one phrase. */
export interface Pick {
  name: string
  /** Whether an earlier phrase of the same section had it too */
  wasPlayed: boolean
}

/** What is decided once for a phrase, and then stays. */
export interface PhrasePlan {
  /** Its section has the moods with which the phrase is played */
  place: Place
  /** The bars of the phrase in its section */
  bars: BarRange
  picks: Partial<Record<PatternPart, Pick>>
}

export interface Planner {
  /**
   * Find the phrase that a bar is in, and plan everything up to there.
   *
   * @param moods - What the game wants. It counts for the phrases that this plans,
   * from the one with `from`, and changes nothing that was planned before
   */
  findPlan: (
    bar: number,
    from?: number,
    moods?: Partial<Moods>
  ) => PhrasePlan | undefined
  /** The chords of the section that a phrase is in. */
  voice: (plan: PhrasePlan) => VoicedSpan[]
  /** The first place of the section immediately following `place`. */
  nextSection: (place: Place) => Place | undefined
  /** The first bar after all phrases planned so far. */
  plannedBar: () => number
  /** The next valid phrase boundary at or after `atBar` (and never before `plannedBar()`). */
  nextBoundary: (atBar?: number) => number
  /** Dynamic transition info for `bar` (distance to next switch, entry flag, and DJ style). */
  transitionAt: (bar: number) => TransitionEffectInfo
}

/** Voiced sections to keep. A phrase needs one, and a new mood makes another. */
const KEPT = 4
/** Maximum phrase plans retained in memory (strict O(1) bound for endless runs). */
const MAX_CACHED_PLANS = 128

/** A fill is only heard at the end of its phrase, and the others all through it. */
function isHeard(part: PatternPart, phrase: BarRange, bars: BarRange): boolean {
  return part === 'fill'
    ? phrase.to > bars.from && phrase.to <= bars.to
    : phrase.to > bars.from && phrase.from < bars.to
}

/**
 * Pick a pattern for each phrase of the music, one phrase after the other.
 *
 * The seed picks, and never the same one twice in a row. For that it has to know the
 * one before, so this starts at the first bar, and remembers what it has picked.
 * Everything else in the composer looks only at its own bar. At a variation of 0,
 * the patterns come in their written order, but fills are always picked.
 *
 * @param nextBoundaryAfter - Optional lookup for the next dynamic transition bar strictly after a bar
 */
export function planPhrases(
  findPlace: FindPlace,
  library: Library,
  nextBoundaryAfter?: (bar: number) => number | undefined,
  transitionStyleAfter?: (bar: number) => DjTransitionStyle | undefined
): Planner {
  const plans = new Map<number, PhrasePlan>()
  const voiced = new Map<string, VoicedSpan[]>()
  /** All phrases before this bar are planned */
  let planned = 0
  /** What each part played last */
  const before = new Map<PatternPart, string>()
  /** What each part has played in this section, one for each phrase */
  const played = new Map<PatternPart, string[]>()

  const plan = (place: Place): PhrasePlan => {
    const { section, sheet, seed, round } = place
    if (place.bar === 0) played.clear()
    const bars = findPhrase(section, sheet.phrase, place.bar)
    const dice = makeDice(seed, section.name, round)
    const picks: PhrasePlan['picks'] = {}
    for (const part of PATTERN_PARTS) {
      const layer = section.layers[part]
      if (!layer || !isHeard(part, bars, barsOf(section, layer))) continue
      const pick = (names: readonly string[], why: string): string =>
        names[Math.floor(dice(part, bars.from, why) * names.length)] ?? ''
      const { patterns } = layer
      const names = played.get(part) ?? []
      let name = patterns[names.length % patterns.length] ?? ''
      if (part === 'fill' || moodAt(section, 'variation', bars.from) > 0) {
        name = pick(patterns, 'pick')
        const last = before.get(part)
        const others = patterns.filter((other) => other !== last)
        if (name === last && others.length > 0) name = pick(others, 'other')
      }
      picks[part] = { name, wasPlayed: names.includes(name) }
      played.set(part, [...names, name])
      before.set(part, name)
    }
    return { place, bars, picks }
  }

  return {
    findPlan: (bar, from = bar, moods) => {
      while (planned <= bar) {
        const place = findPlace(planned)
        if (!place) return
        const { to } = findPhrase(place.section, place.sheet.phrase, place.bar)
        const boundary = nextBoundaryAfter?.(planned)
        const end =
          boundary !== undefined
            ? Math.min(place.start + to, boundary)
            : place.start + to
        const section =
          moods && end > from ? setMoods(place.section, moods) : place.section
        plans.set(planned, plan({ ...place, section }))
        planned = end
      }
      while (plans.size > MAX_CACHED_PLANS) {
        const oldest = plans.keys().next().value
        if (oldest === undefined) break
        plans.delete(oldest)
      }
      const place = findPlace(bar)
      if (!place) return
      const phrase = findPhrase(place.section, place.sheet.phrase, place.bar)
      return plans.get(place.start + phrase.from)
    },

    voice: ({ place: { start, section } }) => {
      const place = findPlace(start)
      if (!place) return []
      const boundary = nextBoundaryAfter?.(start)
      const sectionEnd = start + place.section.bars
      const end =
        boundary !== undefined ? Math.min(sectionEnd, boundary) : sectionEnd
      const next = findPlace(end)
      // The game can make chords richer. Which inversion they have is up to the sheet:
      // another one in the middle of a section would be a jump.
      const { tension } = section.moods
      const nextKey =
        boundary !== undefined && end === boundary && next
          ? ` ->${end}:${next.sheet.name}`
          : ''
      const id = `${start} ${JSON.stringify(tension)}${nextKey}`
      const known = voiced.get(id)
      if (known) return known
      const enrich = (at: Place): Place => ({
        ...at,
        section: {
          ...at.section,
          moods: { ...at.section.moods, tension },
        },
      })
      const isTransition =
        boundary !== undefined && end === boundary && next !== undefined
      const isSet = tension !== place.section.moods.tension
      const spans = voiceSection(
        enrich(place),
        next && isSet ? enrich(next) : next,
        library,
        end < sectionEnd ? end - start : undefined,
        isTransition
      )
      voiced.set(id, spans)
      for (const old of [...voiced.keys()].slice(0, -KEPT)) voiced.delete(old)
      return spans
    },

    nextSection: (place) => findPlace(place.start + place.section.bars),

    plannedBar: () => planned,

    nextBoundary: (atBar) => {
      const minBar = Math.max(0, planned, Math.floor(atBar ?? 0))
      const place = findPlace(minBar)
      if (!place) return minBar
      const phrase = findPhrase(place.section, place.sheet.phrase, place.bar)
      return place.bar === phrase.from ? minBar : place.start + phrase.to
    },

    transitionAt: (bar) => {
      const next = nextBoundaryAfter?.(bar)
      const isEntry = bar > 0 && nextBoundaryAfter?.(bar - 1) === bar
      const style =
        next !== undefined
          ? transitionStyleAfter?.(bar)
          : isEntry
            ? transitionStyleAfter?.(bar - 1)
            : undefined
      return {
        ...(next !== undefined ? { barsToNext: next - bar } : {}),
        ...(isEntry ? { isEntry: true } : {}),
        ...(style !== undefined ? { style } : {}),
      }
    },
  }
}
