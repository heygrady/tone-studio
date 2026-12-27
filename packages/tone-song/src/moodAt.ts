import type { Mood, Section } from './types.js'

/** A mood of a section at one of its bars. The middle of the third bar is `2.5`. */
export function moodAt(section: Section, mood: Mood, bar: number): number {
  const level = section.moods[mood]
  if (typeof level === 'number') return level
  const place = Math.min(1, Math.max(0, bar / section.bars))
  return level.from + (level.to - level.from) * place
}
