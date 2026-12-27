import type { BarRange, Layer, Section } from '../types.js'

/** The phrase that a bar is in. The last one of a section can be shorter. */
export function findPhrase(
  section: Section,
  phrase: number,
  bar: number
): BarRange {
  const from = bar - (bar % phrase)
  return { from, to: Math.min(section.bars, from + phrase) }
}

/** All phrases of a section. */
export function listPhrases(section: Section, phrase: number): BarRange[] {
  const phrases: BarRange[] = []
  for (let bar = 0; bar < section.bars; bar += phrase) {
    phrases.push(findPhrase(section, phrase, bar))
  }
  return phrases
}

/** The bars of a section in which a layer plays. */
export function barsOf(section: Section, layer: Layer): BarRange {
  const { from, to } = layer.bars ?? { from: 0, to: section.bars }
  return { from: Math.max(0, from), to: Math.min(section.bars, to) }
}

/** One time through a pattern. */
export interface Pass extends BarRange {
  /** Whether it has been heard before, so that it may change now */
  isRepeat: boolean
}

/**
 * Patterns repeat until the phrase ends, and start again with the next one.
 *
 * @param bars - How long the pattern is
 * @param heard - The bars in which the layer plays
 * @param wasPlayed - Whether an earlier phrase of the section had the same pattern
 */
export function findPass(
  phrase: BarRange,
  bars: number,
  heard: BarRange,
  wasPlayed: boolean,
  bar: number
): Pass {
  const from = bar - ((bar - phrase.from) % bars)
  const isWholePhrase = bars >= phrase.to - phrase.from
  return {
    from,
    to: Math.min(phrase.to, from + bars),
    isRepeat: isWholePhrase
      ? wasPlayed
      : from > Math.max(phrase.from, heard.from),
  }
}
