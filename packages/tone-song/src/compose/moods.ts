import { moodAt } from '../moodAt.js'
import { MOODS, type Moods, type Section, type SongSheet } from '../types.js'
import { findBar } from './findBar.js'

/** All six moods at a bar of a section, also between two bars. */
export function listMoods(section: Section, bar: number): Moods {
  return {
    energy: moodAt(section, 'energy', bar),
    density: moodAt(section, 'density', bar),
    tension: moodAt(section, 'tension', bar),
    brightness: moodAt(section, 'brightness', bar),
    space: moodAt(section, 'space', bar),
    variation: moodAt(section, 'variation', bar),
  }
}

/**
 * The six moods at a place in the song. They move without steps, so this can be asked
 * for any moment: `2.5` is the middle of the third bar. There are none after the end.
 */
export function findMoods(sheet: SongSheet, bar: number): Moods | undefined {
  const spot = findBar(sheet, Math.floor(bar))
  return spot && listMoods(spot.section, spot.bar + (bar % 1))
}

/** The same section with some moods set from outside. They stay where they are. */
export function setMoods(section: Section, moods: Partial<Moods>): Section {
  const set: Partial<Moods> = {}
  for (const mood of MOODS) {
    const level = moods[mood]
    if (level === undefined || Number.isNaN(level)) continue
    set[mood] = Math.min(1, Math.max(0, level))
  }
  return { ...section, moods: { ...section.moods, ...set } }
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
