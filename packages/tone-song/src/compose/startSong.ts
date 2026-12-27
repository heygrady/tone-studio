import type { Clip } from '@heygrady/tone-midi'
import { keyOf } from '../harmony/key.js'
import { layChords } from '../harmony/layChords.js'
import { findPattern } from '../makeLibrary.js'
import {
  type BarRange,
  type Library,
  type Moods,
  PATTERN_PARTS,
  type Seed,
  type SongSheet,
} from '../types.js'
import { composeBars } from './composeBars.js'
import { countBars, layOut, type Place } from './findBar.js'
import { listMoods } from './moods.js'
import { planPhrases } from './planPhrases.js'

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
  /** Beats in a minute. It changes only where one sheet leads over to the next. */
  findTempo: (bar: number) => number
}

/** Say now what is missing, and not in the middle of the music. */
function check(sheet: SongSheet, library: Library): void {
  if (countBars(sheet) === 0) throw new Error(`"${sheet.name}" has no bars`)
  for (const section of sheet.sections) {
    layChords(section, keyOf(sheet), library)
    for (const part of PATTERN_PARTS) {
      for (const name of section.layers[part]?.patterns ?? []) {
        if (findPattern(library, name)?.part === part) continue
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
 * other patterns, fills and repeats.
 *
 * The same sheets, library, seed and moods give the same music. It remembers what it
 * has played, so a few bars cost the same after ten hours as at the start.
 *
 * @example
 * ```ts
 * const song = startSong(sheets, library, seed)
 * song.compose({ from: 0, to: 4 })
 * song.compose({ from: 4, to: 8 }, { density: 0.9, tension: 0.7 })
 * ```
 */
export function startSong(
  sheets: readonly SongSheet[],
  library: Library,
  seed: Seed
): Song {
  if (sheets.length === 0) throw new Error('A song needs at least one sheet')
  for (const sheet of sheets) check(sheet, library)

  const findPlace = layOut(sheets, seed, true)
  const planner = planPhrases(findPlace, library)
  const at = (bar: number): Place => {
    const place = findPlace(Math.max(0, Math.floor(bar)))
    if (!place) throw new Error(`${bar} is not a bar`)
    return place
  }

  return {
    compose: (bars, moods) => composeBars(planner, library, bars, true, moods),
    findMoods: (bar) => {
      const { section, start } = at(bar)
      return listMoods(section, Math.max(0, bar) - start)
    },
    findTempo: (bar) => at(bar).sheet.tempo,
  }
}
