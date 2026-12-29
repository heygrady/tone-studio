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
  let lastBar = 0

  const composeRange = (
    fromBar: number,
    bars: number,
    moods?: Partial<Moods>
  ): Chunk => {
    const clips = song.compose({ from: fromBar, to: fromBar + bars }, moods)
    return { from: fromBar, bars, clips }
  }

  /**
   * Drop or trim already-composed future bars starting at `recomposeFrom` so
   * a newly queued transition (riser, `isPreSwitch` muting, `V7` turnaround)
   * is immediately recomposed before playback reaches those bars.
   */
  const invalidateFrom = (recomposeFrom: number): void => {
    if (composedTo <= recomposeFrom) return
    const nextChunks: Chunk[] = []
    for (const chunk of chunks) {
      const chunkEnd = chunk.from + chunk.bars
      if (chunkEnd <= recomposeFrom) {
        nextChunks.push(chunk)
      } else if (chunk.from < recomposeFrom) {
        const keepBars = recomposeFrom - chunk.from
        const keepSteps = keepBars * STEPS_PER_BAR
        nextChunks.push({
          from: chunk.from,
          bars: keepBars,
          clips: chunk.clips.map((clip) => ({
            ...clip,
            bars: keepBars,
            notes: clip.notes.filter((note) => note.step < keepSteps),
          })),
        })
      }
    }
    chunks = nextChunks
    composedTo = recomposeFrom
  }

  const advance = (stepIndex: number, moods?: Partial<Moods>): WindowUpdate => {
    const currentBar = Math.floor(Math.max(0, stepIndex) / STEPS_PER_BAR)
    lastBar = currentBar
    let changed = false

    const first = chunks[0]
    if (
      first === undefined ||
      currentBar < first.from ||
      currentBar >= composedTo
    ) {
      const aligned = Math.floor(currentBar / CHUNK_BARS) * CHUNK_BARS
      chunks = [composeRange(aligned, CHUNK_BARS, moods)]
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
      // If `composedTo` was rolled back to a non-aligned bar inside a chunk,
      // compose the exact remaining bars to re-align on the next CHUNK_BARS boundary.
      const remainder = composedTo % CHUNK_BARS
      const span = remainder === 0 ? CHUNK_BARS : CHUNK_BARS - remainder
      chunks.push(composeRange(composedTo, span, moods))
      composedTo += span
      changed = true
    }

    const head = chunks[0]
    if (!changed) return { changed: false, from: head?.from ?? 0, clips: [] }
    return { changed: true, ...mergeChunks(chunks) }
  }

  return {
    advance,
    transitionTo: (target, transitionOptions) => {
      const switchBar = song.transitionTo(target, transitionOptions)
      const recomposeFrom = Math.max(lastBar + 1, switchBar - CHUNK_BARS)
      invalidateFrom(recomposeFrom)
      return switchBar
    },
    setSheets: (sheets, transitionOptions) => {
      const switchBar = song.setSheets(sheets, transitionOptions)
      const recomposeFrom = Math.max(lastBar + 1, switchBar - CHUNK_BARS)
      invalidateFrom(recomposeFrom)
      return switchBar
    },
    findMoods: (bar) => song.findMoods(Math.max(0, bar)),
    findTempo: (bar) => song.findTempo(Math.max(0, bar)),
    findSheet: (bar) => song.findSheet(Math.max(0, bar)),
    findKey: (bar) => song.findKey(Math.max(0, bar)),
    findPlan: (bar) => song.findPlan(Math.max(0, bar)),
    setOptions: (opts) => song.setOptions(opts),
  }
}
