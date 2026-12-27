import { moodAt } from '../moodAt.js'
import {
  type BarRange,
  PATTERN_PARTS,
  type PatternPart,
  type Seed,
  type SongSheet,
} from '../types.js'
import { findBar, listSections, type Spot } from './findBar.js'
import { barsOf, listPhrases } from './phrases.js'
import { makeDice } from './random.js'

/** The pattern that a layer plays in one phrase. */
export interface Pick {
  name: string
  /** Whether an earlier phrase of the same section had it too */
  wasPlayed: boolean
}

export type FindPick = (
  part: PatternPart,
  spot: Spot,
  phrase: BarRange
) => Pick | undefined

/** A fill is only heard at the end of its phrase, and the others all through it. */
function isHeard(part: PatternPart, phrase: BarRange, bars: BarRange): boolean {
  return part === 'fill'
    ? phrase.to > bars.from && phrase.to <= bars.to
    : phrase.to > bars.from && phrase.from < bars.to
}

/**
 * Pick a pattern for each phrase of the song, up to a bar.
 *
 * The seed picks, and never the same one twice in a row. For that it has to know the
 * one before, so this always starts at the first bar of the song. Everything else in
 * the composer looks only at its own bar. At a variation of 0, the patterns come in
 * their written order, but fills are always picked.
 */
export function pickPatterns(
  sheet: SongSheet,
  seed: Seed,
  lastBar: number
): FindPick {
  const picks = new Map<string, Pick>()
  const id = (part: string, { section, round }: Spot, from: number): string =>
    [part, section.name, round, from].join('/')
  const before = new Map<PatternPart, string>()

  for (const spot of listSections(sheet, findBar(sheet, lastBar)?.round ?? 0)) {
    const { section, round } = spot
    const dice = makeDice(seed, section.name, round)
    for (const part of PATTERN_PARTS) {
      const layer = section.layers[part]
      if (!layer) continue
      const heard = barsOf(section, layer)
      const played = new Set<string>()

      const phrases = listPhrases(section, sheet.phrase).filter((phrase) =>
        isHeard(part, phrase, heard)
      )
      for (const [index, { from }] of phrases.entries()) {
        const pick = (names: readonly string[], why: string): string =>
          names[Math.floor(dice(part, from, why) * names.length)] ?? ''
        const { patterns } = layer
        let name = patterns[index % patterns.length] ?? ''
        if (part === 'fill' || moodAt(section, 'variation', from) > 0) {
          name = pick(patterns, 'pick')
          const last = before.get(part)
          const others = patterns.filter((other) => other !== last)
          if (name === last && others.length > 0) name = pick(others, 'other')
        }
        picks.set(id(part, spot, from), { name, wasPlayed: played.has(name) })
        played.add(name)
        before.set(part, name)
      }
    }
  }
  return (part, spot, phrase) => picks.get(id(part, spot, phrase.from))
}
