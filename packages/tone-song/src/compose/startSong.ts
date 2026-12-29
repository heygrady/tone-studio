import { type Clip, STEPS_PER_BAR } from '@heygrady/tone-midi'
import {
  effectiveSectionKey,
  formatKey,
  keyOf,
  type Mode,
} from '../harmony/key.js'
import { layChords } from '../harmony/layChords.js'
import { findPattern } from '../makeLibrary.js'
import {
  type BarRange,
  type Library,
  type Moods,
  PATTERN_PARTS,
  type PatternPart,
  type SectionRole,
  type Seed,
  type SongSheet,
} from '../types.js'
import { composeBars } from './composeBars.js'
import type { DjTransitionStyle, TransitionEffectInfo } from './effects.js'
import { countBars, type FindPlace, layOut, type Place } from './findBar.js'
import { humanizeClips, type HumanizeOptions } from './humanize.js'
import { listMoods } from './moods.js'
import { planPhrases } from './planPhrases.js'

/** Optional groove and transition-FX settings for `startSong`. */
export interface StartSongOptions {
  /** Apply deterministic micro-timing, velocity nuance, and optional swing. */
  humanize?: HumanizeOptions
  /** Emit automated riser, reverse-swell, and drop-impact `effects` clips. */
  effects?: boolean
  /** Enable lead/arp conversation ducking and 2-beat pre-drop pocket breaths. */
  breathe?: boolean
  /** Enable melody-aware chord voicing, lead-arp hocket, and kick-locked bass. */
  interlock?: boolean
}

/** How a dynamic transition moves to a new sheet or playlist. */
export interface TransitionOptions {
  /**
   * Bar at which the new music enters. Rounded up to a phrase boundary so a phrase
   * never breaks in the middle. Defaults to the next uncomposed phrase boundary.
   */
  atBar?: number
  /**
   * Bars over which the tempo glides from the previous sheet to the new sheet.
   * Set to `0` to switch immediately at the boundary. Defaults to `2`.
   */
  tempoBars?: number
  /**
   * When `true`, glides tempo across the lead-out bars *before* `switchBar`
   * (`switchBar - tempoBars .. switchBar`) so the incoming sheet lands dead-on
   * its native tempo at bar 0 of the new track.
   */
  preGlide?: boolean
  /**
   * DJ transition style executed across the final 2 bars before the switch bar.
   * Defaults to `'riser-drop'`.
   */
  transitionStyle?: DjTransitionStyle
}

/** Exact real-time plan snapshot for a single bar, ready for live DJ inspection. */
export interface BarInspection {
  bar: number
  sheet: string
  section: string
  sectionRole?: SectionRole
  /** Effective musical key string when the section modulates (`keyShift` or `modeShift`). */
  key?: string
  /** Active semitone transposition relative to `sheet.key` (omitted when neutral). */
  keyShift?: number
  /** Active scale mode override relative to the shifted tonic (omitted when neutral). */
  modeShift?: Mode
  barInSection: number
  sectionBars: number
  chord?: string
  patterns: Partial<Record<PatternPart, string>>
  transition?: TransitionEffectInfo
}

/** Active musical key info at a bar, ready for key-locked stingers. */
export interface SongKey {
  /** Tonic name, such as `A` or `Bb`. */
  root: string
  /** Scale mode, such as `minor`, `major`, `dorian`, or `lydian`. */
  mode: Mode
  /** Pitch class from `0` (C) to `11` (B). */
  pitchClass: number
  /** Semitone intervals from the root for each degree of the scale. */
  scale: readonly number[]
}

/** Music that never ends. Its bars count up from 0, and never start again. */
export interface Song {
  /**
   * Write the notes of some bars. Ask for them in their order, a few at a time.
   *
   * @param moods - What the game wants now, in place of what the sheet says. The
   * notes follow with the next phrase, so nothing jumps
   */
  compose: (bars: BarRange, moods?: Partial<Moods>) => Clip[]
  /** What the sheet says at any moment: `2.5` is the middle of the third bar. */
  findMoods: (bar: number) => Moods
  /** Beats in a minute. Glides smoothly across dynamic transitions. */
  findTempo: (bar: number) => number
  /** The sheet playing at a bar. */
  findSheet: (bar: number) => SongSheet
  /** The active key and scale at a bar, for key-locked stingers or UI feedback. */
  findKey: (bar: number) => SongKey
  /** Exact active section, chord, patterns, and transition countdown at `bar`. */
  findPlan: (bar: number) => BarInspection | undefined
  /**
   * Smoothly transition to another sheet at the next phrase boundary, voice-leading
   * chords into its first chord and gliding tempo over `tempoBars`. Returns the bar
   * at which the new sheet begins.
   *
   * Passing a sheet name looks it up among the sheets given to `startSong`,
   * `setSheets`, or earlier `transitionTo` calls.
   */
  transitionTo: (
    target: SongSheet | string,
    options?: TransitionOptions
  ) => number
  /**
   * Replace the upcoming playlist starting at the next phrase boundary. Validates
   * every sheet up front and returns the bar at which the new list begins.
   */
  setSheets: (
    sheets: readonly SongSheet[],
    options?: TransitionOptions
  ) => number
  /**
   * Reactively update `humanize`, `effects`, `breathe`, or `interlock` options
   * without recreating the song window or losing phrase history.
   */
  setOptions: (options: Partial<StartSongOptions>) => void
}

const DEFAULT_TEMPO_BARS = 2
/** Bars of past segment history to retain (strict O(1) endless DJ runs). */
const SEGMENT_HISTORY_BARS = 16
/** Maximum distinct sheets retained in the `known` lookup map (LRU/FIFO cap). */
const MAX_KNOWN_SHEETS = 16

interface Segment {
  fromBar: number
  findPlace: FindPlace
  fromTempo?: number
  tempoBars: number
  preGlide?: boolean
  transitionStyle: DjTransitionStyle
}

/** Say now what is missing, and not in the middle of the music. */
function check(sheet: SongSheet, library: Library): void {
  if (countBars(sheet) === 0) throw new Error(`"${sheet.name}" has no bars`)
  for (const section of sheet.sections) {
    layChords(section, keyOf(sheet), library, sheet)
    for (const part of PATTERN_PARTS) {
      for (const name of section.layers[part]?.patterns ?? []) {
        if (findPattern(library, name, sheet)?.part === part) continue
        throw new Error(
          `Section "${section.name}": there is no pattern "${name}" for ${part} in the library`
        )
      }
    }
  }
}

/**
 * Start music that goes on for as long as somebody asks.
 *
 * The sheets lead into each other, in their order. The first time, each is played from
 * its start, and after that from its `loop` section. Every round is a new take, with
 * other patterns, fills and repeats. Call `transitionTo` or `setSheets` to steer into
 * a new track at the next phrase boundary with voice-led chords and a gradual tempo
 * glide.
 *
 * The same sheets, library, seed, transitions and moods give the same music. It
 * remembers what it has played, so a few bars cost the same after ten hours as at
 * the start.
 *
 * @example
 * ```ts
 * const song = startSong(sheets, library, seed)
 * song.compose({ from: 0, to: 4 })
 * song.compose({ from: 4, to: 8 }, { density: 0.9, tension: 0.7 })
 * song.transitionTo('ember-1')
 * ```
 */
export function startSong(
  sheets: readonly SongSheet[],
  library: Library,
  seed: Seed,
  options?: StartSongOptions
): Song {
  if (sheets.length === 0) throw new Error('A song needs at least one sheet')
  const known = new Map<string, SongSheet>()
  const rememberSheet = (sheet: SongSheet) => {
    known.delete(sheet.name)
    known.set(sheet.name, sheet)
    while (known.size > MAX_KNOWN_SHEETS) {
      const oldest = known.keys().next().value
      if (oldest === undefined) break
      known.delete(oldest)
    }
  }
  for (const sheet of sheets) {
    check(sheet, library)
    rememberSheet(sheet)
  }

  let currentOptions: StartSongOptions = { ...options }

  let segments: Segment[] = [
    {
      fromBar: 0,
      findPlace: layOut(sheets, seed, true),
      tempoBars: 0,
      transitionStyle: 'riser-drop',
    },
  ]

  const pruneSegments = (currentBar: number) => {
    if (segments.length <= 2) return
    const floor = Math.max(0, currentBar - SEGMENT_HISTORY_BARS)
    let keepFrom = 0
    for (let i = 1; i < segments.length; i++) {
      const seg = segments[i]
      if (seg !== undefined && seg.fromBar <= floor) keepFrom = i
      else break
    }
    if (keepFrom > 0) {
      segments = segments.slice(keepFrom)
    }
  }

  const segmentAt = (bar: number): Segment => {
    const first = segments[0]
    if (!first) throw new Error('A song needs at least one sheet')
    let active = first
    for (let index = 1; index < segments.length; index++) {
      const candidate = segments[index]
      if (candidate && candidate.fromBar <= bar) active = candidate
      else break
    }
    return active
  }

  const nextBoundaryAfter = (bar: number): number | undefined => {
    for (const segment of segments) {
      if (segment.fromBar > bar) return segment.fromBar
    }
    return
  }

  const transitionStyleAfter = (bar: number): DjTransitionStyle | undefined => {
    for (const segment of segments) {
      if (segment.fromBar > bar) return segment.transitionStyle
    }
    return
  }

  const findPlace: FindPlace = (bar) => {
    if (bar < 0) return
    const segment = segmentAt(bar)
    const place = segment.findPlace(bar - segment.fromBar)
    return place && { ...place, start: place.start + segment.fromBar }
  }

  const planner = planPhrases(
    findPlace,
    library,
    nextBoundaryAfter,
    transitionStyleAfter
  )

  const at = (bar: number): Place => {
    const place = findPlace(Math.max(0, Math.floor(bar)))
    if (!place) throw new Error(`${bar} is not a bar`)
    return place
  }

  const tempoAt = (bar: number): number => {
    const safeBar = Math.max(0, bar)
    const segment = segmentAt(Math.floor(safeBar))
    // Check whether an upcoming segment with `preGlide` is already gliding tempo
    // across the lead-out bars before its `fromBar`.
    const upcoming = segments.find(
      (s) =>
        s.preGlide === true &&
        s.tempoBars > 0 &&
        s.fromTempo !== undefined &&
        safeBar >= s.fromBar - s.tempoBars &&
        safeBar < s.fromBar
    )
    if (upcoming !== undefined && upcoming.fromTempo !== undefined) {
      const nextTarget = at(upcoming.fromBar).sheet.tempo
      const progress =
        (safeBar - (upcoming.fromBar - upcoming.tempoBars)) / upcoming.tempoBars
      const eased =
        0.5 - 0.5 * Math.cos(Math.PI * Math.min(1, Math.max(0, progress)))
      return upcoming.fromTempo + (nextTarget - upcoming.fromTempo) * eased
    }
    const target = at(safeBar).sheet.tempo
    if (
      segment.preGlide === true ||
      segment.fromTempo === undefined ||
      segment.tempoBars <= 0 ||
      safeBar >= segment.fromBar + segment.tempoBars
    ) {
      return target
    }
    const progress = (safeBar - segment.fromBar) / segment.tempoBars
    const eased =
      0.5 - 0.5 * Math.cos(Math.PI * Math.min(1, Math.max(0, progress)))
    return segment.fromTempo + (target - segment.fromTempo) * eased
  }

  const setSheets = (
    nextSheets: readonly SongSheet[],
    options?: TransitionOptions
  ): number => {
    if (nextSheets.length === 0) {
      throw new Error('A song needs at least one sheet')
    }
    for (const sheet of nextSheets) check(sheet, library)
    for (const sheet of nextSheets) rememberSheet(sheet)

    const switchBar = planner.nextBoundary(options?.atBar)
    pruneSegments(switchBar)
    const fromTempo = switchBar > 0 ? tempoAt(switchBar - 0.001) : undefined
    const tempoBars =
      switchBar > 0 ? Math.max(0, options?.tempoBars ?? DEFAULT_TEMPO_BARS) : 0
    const segSeed = switchBar === 0 ? seed : `${seed}@${switchBar}`

    // Replace any uncomposed future segments at or after the new boundary so rapid
    // screen changes steer straight to the latest target without a backlog.
    segments = [
      ...segments.filter((segment) => segment.fromBar < switchBar),
      {
        fromBar: switchBar,
        findPlace: layOut(nextSheets, segSeed, true),
        ...(fromTempo !== undefined ? { fromTempo } : {}),
        tempoBars,
        ...(options?.preGlide ? { preGlide: true } : {}),
        transitionStyle: options?.transitionStyle ?? 'riser-drop',
      },
    ]
    return switchBar
  }

  const transitionTo = (
    target: SongSheet | string,
    options?: TransitionOptions
  ): number => {
    const sheet = typeof target === 'string' ? known.get(target) : target
    if (!sheet) {
      throw new Error(`There is no sheet "${target}" in this song`)
    }
    return setSheets([sheet], options)
  }

  return {
    compose: (bars, moods) => {
      pruneSegments(bars.from)
      const clips = composeBars(
        planner,
        library,
        bars,
        true,
        moods,
        currentOptions.effects ?? false,
        currentOptions.breathe ?? false,
        currentOptions.interlock ?? false
      )
      return humanizeClips(clips, currentOptions.humanize, seed, bars.from)
    },
    findMoods: (bar) => {
      const { section, start } = at(bar)
      return listMoods(section, Math.max(0, bar) - start)
    },
    findTempo: tempoAt,
    findSheet: (bar) => at(bar).sheet,
    findKey: (bar) => {
      const place = at(bar)
      const key = effectiveSectionKey(place.sheet, place.section)
      return {
        root: key.tonic,
        mode: key.mode,
        pitchClass: key.root,
        scale: key.scale,
      }
    },
    findPlan: (bar) => {
      const safeBar = Math.max(0, Math.floor(bar))
      const plan = planner.findPlan(safeBar)
      if (!plan) return
      const { place, picks } = plan
      const barInSection = safeBar - place.start
      const barStep = barInSection * STEPS_PER_BAR
      const spans = planner.voice(plan)
      const span =
        spans.find((s) => s.from <= barStep && barStep < s.to) ?? spans[0]
      const chord = span?.chord.name ?? span?.chord.numeral
      const patterns: Partial<Record<PatternPart, string>> = {}
      for (const part of PATTERN_PARTS) {
        const name = picks[part]?.name
        if (name !== undefined) patterns[part] = name
      }
      const tx = planner.transitionAt(safeBar)
      const hasTx = tx.barsToNext !== undefined || tx.isEntry === true
      const { keyShift, modeShift } = place.section
      const isModulated =
        (keyShift !== undefined && keyShift !== 0) || modeShift !== undefined
      const effectiveKey = isModulated
        ? formatKey(effectiveSectionKey(place.sheet, place.section))
        : undefined
      return {
        bar: safeBar,
        sheet: place.sheet.name,
        section: place.section.name,
        ...(place.section.role !== undefined
          ? { sectionRole: place.section.role }
          : {}),
        ...(effectiveKey !== undefined ? { key: effectiveKey } : {}),
        ...(keyShift !== undefined && keyShift !== 0 ? { keyShift } : {}),
        ...(modeShift !== undefined ? { modeShift } : {}),
        barInSection,
        sectionBars: place.section.bars,
        ...(chord !== undefined ? { chord } : {}),
        patterns,
        ...(hasTx ? { transition: tx } : {}),
      }
    },
    transitionTo,
    setSheets,
    setOptions: (next) => {
      currentOptions = { ...currentOptions, ...next }
    },
  }
}
