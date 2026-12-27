import type { Pattern, Section } from '../types.js'

export interface Phrase {
  /** Its first bar in the section */
  from: number
  /** The bar after its last one */
  to: number
}

/** The phrase that a bar is in. The last one of a section can be shorter. */
export function findPhrase(
  section: Section,
  phrase: number,
  bar: number
): Phrase {
  const from = bar - (bar % phrase)
  return { from, to: Math.min(section.bars, from + phrase) }
}

/** One time through a pattern. */
export interface Pass extends Phrase {
  /** The first one in its phrase is played as written. Later ones may vary */
  isFirst: boolean
}

/** Patterns repeat until the phrase ends, and start again with the next one. */
export function findPass(phrase: Phrase, pattern: Pattern, bar: number): Pass {
  const bars = pattern.bars.length
  const from = bar - ((bar - phrase.from) % bars)
  return {
    from,
    to: Math.min(phrase.to, from + bars),
    isFirst: from === phrase.from,
  }
}
