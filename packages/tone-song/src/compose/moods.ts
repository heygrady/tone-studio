import { moodAt } from '../moodAt.js'
import type { Moods, SongSheet } from '../types.js'
import { findBar } from './findBar.js'

/**
 * The six moods at a place in the song. They move without steps, so this can be asked
 * for any moment: `2.5` is the middle of the third bar. There are none after the end.
 */
export function findMoods(sheet: SongSheet, bar: number): Moods | undefined {
  const spot = findBar(sheet, Math.floor(bar))
  if (!spot) return
  const { section } = spot
  const at = spot.bar + (bar % 1)
  return {
    energy: moodAt(section, 'energy', at),
    density: moodAt(section, 'density', at),
    tension: moodAt(section, 'tension', at),
    brightness: moodAt(section, 'brightness', at),
    space: moodAt(section, 'space', at),
    variation: moodAt(section, 'variation', at),
  }
}

/** How loud each sign is, as a MIDI velocity. */
export const LOUDNESS = { soft: 50, normal: 90, loud: 120 } as const

export type Mark = keyof typeof LOUDNESS

/** Energy is how hard the notes are played: 0.5 is as written. */
export function playLoudness(mark: Mark, energy: number, change = 0): number {
  const loudness = LOUDNESS[mark] + (energy - 0.5) * 40 + change
  return Math.min(127, Math.max(1, Math.round(loudness)))
}

/**
 * How many of the repeats change. It rises fast at first: 0.3 changes about half of
 * them, and 1 changes all.
 */
export function shareOfChanges(variation: number): number {
  return variation * (2 - variation)
}
