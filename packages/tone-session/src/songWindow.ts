import {
  type Clip,
  type ClipNote,
  type Part,
  STEPS_PER_BAR,
} from '@heygrady/tone-midi'
import {
  type BarInspection,
  type Library,
  type Moods,
  type Seed,
  type Song,
  type SongKey,
  type SongSheet,
  startSong,
  type StartSongOptions,
  type TransitionOptions,
} from '@heygrady/tone-song'

/** Bars composed in each chunk. Matches a standard phrase. */
export const CHUNK_BARS = 4
/** Compose the next chunk when the clock is within this many bars of the end. */
const LOOKAHEAD_BARS = 1

interface Chunk {
  from: number
  bars: number
  clips: Clip[]
}

export interface WindowUpdate {
  changed: boolean
  from: number
  clips: Clip[]
}

export interface SongWindow {
  /** Advance the rolling window for `stepIndex`, composing ahead as needed. */
  advance: (stepIndex: number, moods?: Partial<Moods>) => WindowUpdate
  /**
   * Transition to a target sheet (or known sheet name) at the next uncomposed
   * phrase boundary via `startSong.transitionTo`, with voice-led chords and
   * cosine tempo glide. Returns the bar at which the new sheet begins.
   */
  transitionTo: (
    target: SongSheet | string,
    options?: TransitionOptions
  ) => number
  /**
   * Replace the upcoming playlist at the next uncomposed phrase boundary via
   * `startSong.setSheets`. Returns the bar at which the new list begins.
   */
  setSheets: (
    sheets: readonly SongSheet[],
    options?: TransitionOptions
  ) => number
  /** The sheet's moods at a fractional bar. */
  findMoods: (bar: number) => Moods
  /** Beats per minute at a bar (glides smoothly across transitions). */
  findTempo: (bar: number) => number
  /** The active sheet at a bar. */
  findSheet: (bar: number) => SongSheet
  /** The active musical key and scale at a bar. */
  findKey: (bar: number) => SongKey
  /** Full planner introspection snapshot for a bar. */
  findPlan: (bar: number) => BarInspection | undefined
  /** Reactively update composition options (`humanize`, `effects`, `breathe`, `interlock`). */
  setOptions: (options: Partial<StartSongOptions>) => void
}

/** Merge contiguous chunks into one clip per part, preserving step offsets. */
export function mergeChunks(chunks: readonly Chunk[]): {
  from: number
  clips: Clip[]
} {
  const first = chunks[0]
  if (first === undefined) return { from: 0, clips: [] }
  const windowFrom = first.from
  const totalBars = chunks.reduce((sum, chunk) => sum + chunk.bars, 0)
  const byPart = new Map<Part, ClipNote[]>()

  for (const chunk of chunks) {
    const offset = (chunk.from - windowFrom) * STEPS_PER_BAR
    for (const clip of chunk.clips) {
      let notes = byPart.get(clip.part)
      if (notes === undefined) {
        notes = []
        byPart.set(clip.part, notes)
      }
      for (const note of clip.notes) {
        notes.push({ ...note, step: note.step + offset })
      }
    }
  }

  const clips: Clip[] = []
  for (const [part, notes] of byPart) {
    clips.push({ part, bars: totalBars, notes })
  }
  // Keep window length non-zero even in silent bars so ringing notes finish.
  if (clips.length === 0 && totalBars > 0) {
    clips.push({ part: 'drums', bars: totalBars, notes: [] })
  }
  return { from: windowFrom, clips }
}

/**
 * Maintains a rolling window of composed clips from `startSong`, advancing
 * smoothly without end and delegating dynamic track/playlist transitions to
 * `song.transitionTo` / `song.setSheets`.
 */
export function createSongWindow(
  initialSheets: readonly SongSheet[],
  initialLibrary: Library,
  initialSeed: Seed,
  options?: StartSongOptions
): SongWindow {
  const song: Song = startSong(
    initialSheets,
    initialLibrary,
    initialSeed,
    options
  )
  let chunks: Chunk[] = []
  let composedTo = 0

  const composeChunk = (fromBar: number, moods?: Partial<Moods>): Chunk => {
    const clips = song.compose(
      { from: fromBar, to: fromBar + CHUNK_BARS },
      moods
    )
    return { from: fromBar, bars: CHUNK_BARS, clips }
  }

  const advance = (stepIndex: number, moods?: Partial<Moods>): WindowUpdate => {
    const currentBar = Math.floor(Math.max(0, stepIndex) / STEPS_PER_BAR)
    let changed = false

    const first = chunks[0]
    if (
      first === undefined ||
      currentBar < first.from ||
      currentBar >= composedTo
    ) {
      const aligned = Math.floor(currentBar / CHUNK_BARS) * CHUNK_BARS
      chunks = [composeChunk(aligned, moods)]
      composedTo = aligned + CHUNK_BARS
      changed = true
    }

    while (chunks.length > 1) {
      const head = chunks[0]
      if (head === undefined || head.from + head.bars > currentBar) break
      chunks.shift()
      changed = true
    }

    while (currentBar >= composedTo - LOOKAHEAD_BARS) {
      chunks.push(composeChunk(composedTo, moods))
      composedTo += CHUNK_BARS
      changed = true
    }

    const head = chunks[0]
    if (!changed) return { changed: false, from: head?.from ?? 0, clips: [] }
    return { changed: true, ...mergeChunks(chunks) }
  }

  return {
    advance,
    transitionTo: (target, options) => song.transitionTo(target, options),
    setSheets: (sheets, options) => song.setSheets(sheets, options),
    findMoods: (bar) => song.findMoods(Math.max(0, bar)),
    findTempo: (bar) => song.findTempo(Math.max(0, bar)),
    findSheet: (bar) => song.findSheet(Math.max(0, bar)),
    findKey: (bar) => song.findKey(Math.max(0, bar)),
    findPlan: (bar) => song.findPlan(Math.max(0, bar)),
    setOptions: (opts) => song.setOptions(opts),
  }
}
