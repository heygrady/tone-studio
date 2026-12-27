import {
  type Clip,
  type ClipNote,
  type Part,
  STEPS_PER_BAR,
} from '@heygrady/tone-midi'
import {
  type Library,
  type Moods,
  type Seed,
  type Song,
  type SongSheet,
  startSong,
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

interface Segment {
  originBar: number
  song: Song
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
   * Queue a transition to a new sheet list at the next phrase boundary after
   * the last scheduled step. Returns an updated window if an unplayed chunk
   * was replaced.
   */
  switchTo: (
    sheets: readonly SongSheet[],
    library: Library,
    seed: Seed,
    moods?: Partial<Moods>
  ) => WindowUpdate
  /** The sheet's moods at a fractional bar. */
  findMoods: (bar: number) => Moods
  /** Beats per minute at a bar. */
  findTempo: (bar: number) => number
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
 * smoothly without end and supporting seamless transitions to new sheets at
 * phrase boundaries.
 */
export function createSongWindow(
  initialSheets: readonly SongSheet[],
  initialLibrary: Library,
  initialSeed: Seed
): SongWindow {
  let segments: Segment[] = [
    {
      originBar: 0,
      song: startSong(initialSheets, initialLibrary, initialSeed),
    },
  ]
  let chunks: Chunk[] = []
  let composedTo = 0
  let lastStep = -1

  const segmentFor = (bar: number): Segment => {
    let match = segments[0]
    for (const segment of segments) {
      if (segment.originBar <= bar) match = segment
      else break
    }
    if (match === undefined) {
      throw new Error('SongWindow has no active segment')
    }
    return match
  }

  const composeChunk = (fromBar: number, moods?: Partial<Moods>): Chunk => {
    const segment = segmentFor(fromBar)
    const localFrom = fromBar - segment.originBar
    const clips = segment.song.compose(
      { from: localFrom, to: localFrom + CHUNK_BARS },
      moods
    )
    return { from: fromBar, bars: CHUNK_BARS, clips }
  }

  const pruneSegments = (oldestBar: number) => {
    let keepFrom = 0
    for (let i = 0; i < segments.length; i++) {
      const seg = segments[i]
      if (seg !== undefined && seg.originBar <= oldestBar) keepFrom = i
    }
    if (keepFrom > 0) segments = segments.slice(keepFrom)
  }

  const advance = (stepIndex: number, moods?: Partial<Moods>): WindowUpdate => {
    if (stepIndex > lastStep) lastStep = stepIndex
    const currentBar = Math.floor(Math.max(0, stepIndex) / STEPS_PER_BAR)
    let changed = false

    if (chunks.length === 0 || currentBar >= composedTo) {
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
    if (head !== undefined) pruneSegments(head.from)

    if (!changed) return { changed: false, from: head?.from ?? 0, clips: [] }
    return { changed: true, ...mergeChunks(chunks) }
  }

  const switchTo = (
    sheets: readonly SongSheet[],
    library: Library,
    seed: Seed,
    moods?: Partial<Moods>
  ): WindowUpdate => {
    const nextSong = startSong(sheets, library, seed)
    // Next phrase boundary strictly after whatever step was already scheduled.
    const switchBar =
      lastStep < 0
        ? 0
        : (Math.floor(lastStep / (CHUNK_BARS * STEPS_PER_BAR)) + 1) * CHUNK_BARS

    // Replace any pending segment at or after switchBar.
    segments = [
      ...segments.filter((s) => s.originBar < switchBar),
      { originBar: switchBar, song: nextSong },
    ]

    // Drop any pre-composed chunks at or after switchBar (they have not played yet).
    const beforeCount = chunks.length
    chunks = chunks.filter((chunk) => chunk.from < switchBar)
    const lastKept = chunks.at(-1)
    composedTo =
      lastKept !== undefined ? lastKept.from + lastKept.bars : switchBar

    const step = Math.max(0, lastStep)
    const result = advance(step, moods)
    if (result.changed) return result
    if (chunks.length !== beforeCount) {
      return { changed: true, ...mergeChunks(chunks) }
    }
    return { changed: false, from: chunks[0]?.from ?? 0, clips: [] }
  }

  return {
    advance,
    switchTo,
    findMoods(bar) {
      const safeBar = Math.max(0, bar)
      const segment = segmentFor(Math.floor(safeBar))
      return segment.song.findMoods(Math.max(0, safeBar - segment.originBar))
    },
    findTempo(bar) {
      const safeBar = Math.max(0, bar)
      const segment = segmentFor(Math.floor(safeBar))
      return segment.song.findTempo(Math.max(0, safeBar - segment.originBar))
    },
  }
}
