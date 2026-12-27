import {
  compose,
  countBars,
  findMoods,
  type Library,
  type Seed,
  type SongSheet,
} from '@heygrady/tone-song'
import type { Rig, Session } from './session.js'

export interface SongOptions {
  /** Which take. Default: the one of the sheet */
  seed?: Seed | undefined
  /** How many bars from the start. Default: all, each section once */
  bars?: number | undefined
}

/** Has a song composed, and puts it on the desk with a rig. */
export function songSession(
  sheet: SongSheet,
  library: Library,
  rig: Rig,
  { seed = sheet.seed, bars = countBars(sheet) }: SongOptions = {}
): Session {
  return {
    tempo: sheet.tempo,
    clips: compose(sheet, library, seed, { from: 0, to: bars }),
    rig,
    moods: Array.from({ length: bars + 1 }, (_, bar) =>
      findMoods(sheet, bar)
    ).flatMap((moods) => {
      if (moods === undefined) return []
      const { energy, brightness, space } = moods
      return [{ energy, brightness, space }]
    }),
  }
}
