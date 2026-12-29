/**
 * What is written down before anything plays: patterns, progressions and song
 * sheets. All of it is plain data, and `docs/format.md` shows the same as text.
 */

import type { DrumVoice } from '@heygrady/tone-midi'
import type { Mode } from './harmony/key.js'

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

/** The moods at one moment. */
export type Moods = Record<Mood, number>

/** A mood that moves in a straight line, from the start of a section to its end. */
export interface Ramp {
  from: number
  to: number
}

/** The moods of a section. Each stays where it is, or moves. */
export type SectionMoods = Record<Mood, number | Ramp>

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

export const PROGRESSION_ROLES = [
  'period',
  'borrow',
  'slow',
  'standard',
] as const

export type ProgressionRole = (typeof PROGRESSION_ROLES)[number]

export const SECTION_ROLES = [
  'intro',
  'overture',
  'verse',
  'pre-chorus',
  'build',
  'peak',
  'vamp',
  'bridge',
  'solo',
  'breakdown',
  'reprise',
  'outro',
  'coda',
] as const

export type SectionRole = (typeof SECTION_ROLES)[number]

/** High-level structural category grouping the 13 semantic `SectionRole` values. */
export type SectionRoleCategory =
  | 'opening'
  | 'groove'
  | 'tension'
  | 'peak'
  | 'contrast'
  | 'break'
  | 'closing'

/** Map any `SectionRole` to its semantic `SectionRoleCategory`. */
export function sectionRoleCategory(role: SectionRole): SectionRoleCategory {
  switch (role) {
    case 'intro':
    case 'overture':
      return 'opening'
    case 'verse':
    case 'vamp':
      return 'groove'
    case 'pre-chorus':
    case 'build':
      return 'tension'
    case 'peak':
    case 'solo':
    case 'reprise':
      return 'peak'
    case 'bridge':
      return 'contrast'
    case 'breakdown':
      return 'break'
    case 'outro':
    case 'coda':
      return 'closing'
  }
}

export function isOpeningRole(role?: SectionRole): boolean {
  return role !== undefined && sectionRoleCategory(role) === 'opening'
}

export function isGrooveRole(role?: SectionRole): boolean {
  return role !== undefined && sectionRoleCategory(role) === 'groove'
}

export function isTensionRole(role?: SectionRole): boolean {
  return role !== undefined && sectionRoleCategory(role) === 'tension'
}

export function isPeakRole(role?: SectionRole): boolean {
  return role !== undefined && sectionRoleCategory(role) === 'peak'
}

export function isClosingRole(role?: SectionRole): boolean {
  return role !== undefined && sectionRoleCategory(role) === 'closing'
}

/** Declarative producer moments scheduled inside a section. */
export const SECTION_MOMENTS = [
  'bass-solo',
  'drum-break',
  'stop-time',
  'final-chorus-lift',
] as const

export type SectionMoment = (typeof SECTION_MOMENTS)[number]

export interface Progression {
  kind: 'progression'
  name: string
  mode: string
  role?: ProgressionRole
  note?: string
  harmony: ChordBars
}

/** What one part plays in a section. */
export interface Layer {
  /** The names of its patterns. With more than one, each phrase gets one of them */
  patterns: string[]
  /** The bars of the section in which it plays. Without them, it plays in all */
  bars?: BarRange
}

export interface Section {
  name: string
  bars: number
  /** Semantic structural role driving risers, impacts, and pocket drops. */
  role?: SectionRole
  /** Optional declarative producer moment (`bass-solo`, `drum-break`, etc.). */
  moment?: SectionMoment
  /** Anticipate bar-2 and bar-4 downbeat chord changes by 2 steps (`& of 4`). */
  harmonicPush?: boolean
  /** Explicitly request a rising pre-drop snare/tom roll even when `drums` has a breath gap. */
  preDropRoll?: boolean
  /** Optional semitone transposition relative to `sheet.key` (e.g. `+2` whole-step lift, `+3` relative major). */
  keyShift?: number
  /** Optional scale mode override relative to the shifted tonic (e.g. `'major'`, `'dorian'`, `'lydian'`). */
  modeShift?: Mode
  /** The name of a progression, or the chords themselves */
  harmony: string | ChordBars
  /** A part that is not here is silent */
  layers: Partial<Record<PatternPart, Layer>>
  moods: SectionMoods
  note?: string
}

/** Explicit Ableton/Rekordbox-style arrangement cue markers for a song sheet. */
export interface ArrangementCueSheet {
  readonly totalBars: number
  readonly phraseBars: number
  readonly introEndBar: number
  readonly dropBar: number
  readonly mixOutStartBar: number
  readonly mixOutEndBar: number
  readonly loopRange?: { readonly from: number; readonly to: number }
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
  /** Optional Ableton/Rekordbox-style arrangement cue markers (intro, drop, mix-out). */
  cueSheet?: ArrangementCueSheet
  /** Optional sheet-local patterns overriding `library.patterns` (makes generated sheets self-contained). */
  patterns?: Record<string, Pattern>
  /** Optional sheet-local progressions overriding `library.progressions`. */
  progressions?: Record<string, Progression>
  sections: Section[]
}

export type Item = Pattern | Progression | SongSheet

export interface Library {
  patterns: Record<string, Pattern>
  progressions: Record<string, Progression>
}

/** The same seed gives the same notes. Another one gives another take. */
export type Seed = string | number

/** Bars, counted from 0. `to` is the first bar that is left out. */
export interface BarRange {
  from: number
  to: number
}
