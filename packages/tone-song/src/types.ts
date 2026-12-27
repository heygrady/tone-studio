/**
 * What is written down before anything plays: patterns, progressions and song
 * sheets. All of it is plain data, and `docs/format.md` shows the same as text.
 */

import type { DrumVoice } from './drums.js'

/** What a pattern can be for. A fill is played by the drums. */
export const PATTERN_PARTS = [
  'drums',
  'fill',
  'bass',
  'chords',
  'arp',
  'lead',
] as const

export type PatternPart = (typeof PATTERN_PARTS)[number]

/** The six moods, each from 0 to 1. There are no others. */
export const MOODS = [
  'energy',
  'density',
  'tension',
  'brightness',
  'space',
  'variation',
] as const

export type Mood = (typeof MOODS)[number]
export type Moods = Record<Mood, number>

/**
 * One bar of a pattern: a row for each voice, with 16 signs, one for each step.
 * The drums have a row for each drum. The chords have one row, `chord`. Bass, arp
 * and lead have `notes`, and `octave` and `loud` where they need them.
 */
export type PatternBar = Record<string, string>

export interface Pattern {
  kind: 'pattern'
  name: string
  part: PatternPart
  /** Bass, arp and lead: the numbers are steps of the chord, or of the key */
  in?: 'chord' | 'key'
  /** Fills: the drum that is hit on the first beat after the fill */
  lands?: DrumVoice
  note?: string
  bars: PatternBar[]
}

/** The chords of each bar, in numerals. A bar has 1, 2 or 4, all equally long. */
export type ChordBars = string[][]

export interface Progression {
  kind: 'progression'
  name: string
  mode: string
  note?: string
  harmony: ChordBars
}

export interface Section {
  name: string
  bars: number
  /** The name of a progression, or the chords themselves */
  harmony: string | ChordBars
  /** The name of the pattern that each part plays. A part that is not here is silent */
  patterns: Partial<Record<PatternPart, string>>
  moods: Moods
  note?: string
}

export interface SongSheet {
  kind: 'sheet'
  name: string
  style: string
  /** Such as `A minor` or `Bb major` */
  key: string
  /** Beats in a minute */
  tempo: number
  /** The take that the sheet is meant to be heard in. `compose` can play others */
  seed: string
  /** Bars in a phrase. Fills are at the end of one */
  phrase: number
  /** The section to go on with after the last one. Without it, the song ends */
  loop?: string
  note?: string
  sections: Section[]
}

export type Item = Pattern | Progression | SongSheet

export interface Library {
  patterns: Record<string, Pattern>
  progressions: Record<string, Progression>
}

/** The same seed gives the same notes. Another one gives another take. */
export type Seed = string | number

/** Bars of the song, counted from 0. `to` is the first bar that is left out. */
export interface BarRange {
  from: number
  to: number
}
