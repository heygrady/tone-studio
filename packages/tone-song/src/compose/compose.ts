import type { Clip } from '@heygrady/tone-midi'
import type { BarRange, Library, Seed, SongSheet } from '../types.js'
import { composeBars } from './composeBars.js'
import { layOut } from './findBar.js'
import { humanizeClips, type HumanizeOptions } from './humanize.js'
import { planPhrases } from './planPhrases.js'

/** Optional groove and transition-FX controls for `compose`. */
export interface ComposeOptions {
  /** Apply deterministic micro-timing, velocity nuance, and optional swing. */
  humanize?: HumanizeOptions
  /** Emit automated riser, reverse-swell, and drop-impact `effects` clips. */
  effects?: boolean
  /** Enable lead/arp conversation ducking and 2-beat pre-drop pocket breaths. */
  breathe?: boolean
  /** Enable melody-aware chord voicing, lead-arp hocket, and kick-locked bass. */
  interlock?: boolean
}

/**
 * Write the notes for some bars of a song.
 *
 * The same sheet, library, seed and bars always give the same notes, whatever was
 * asked for before. There is one clip for each part that plays in these bars. A
 * note is in the clip in which it starts, and may ring on past its end.
 *
 * Of the six moods, it uses density, variation, tension and energy. Brightness and
 * space are not in the notes, but in the sound. `docs/composer.md` says what each
 * one does.
 *
 * It starts from the first bar on every call. For music that goes on for a long time,
 * use `startSong`.
 *
 * @param sheet - The song
 * @param library - The patterns and progressions that the sheet names
 * @param seed - Another seed gives another take. `sheet.seed` is the one it was
 * written with
 * @param bars - Which bars, counted from 0, without the last one: from 0 to 4 are
 * the first four
 * @param options - Optional humanization and automated `effects` clips
 */
export function compose(
  sheet: SongSheet,
  library: Library,
  seed: Seed,
  bars: BarRange,
  options?: ComposeOptions
): Clip[] {
  const planner = planPhrases(layOut([sheet], seed, false), library)
  const clips = composeBars(
    planner,
    library,
    bars,
    true,
    undefined,
    options?.effects ?? false,
    options?.breathe ?? false,
    options?.interlock ?? false
  )
  return humanizeClips(clips, options?.humanize, seed, bars.from)
}
