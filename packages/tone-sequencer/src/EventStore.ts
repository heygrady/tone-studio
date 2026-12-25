import type { Accessor } from 'solid-js'
import type { NoteEvent } from './primitives/types.js'

// -- App-layer types (clip-local coordinates) --

/** App-layer note event in clip-local step coordinates */
export interface ClipNoteEvent {
  step: number // 0-based, 16 steps per bar, relative to clip start
  pitch: number // MIDI 0-127
  velocity: number // 0-1
  durationSteps: number // length in sixteenth notes
}

/** Chord symbol for a bar */
export interface ChordSymbol {
  root: string
  quality: string
}

// -- EventStore interface --

/**
 * A queryable event index. Players pull events for their current window
 * instead of receiving compiled data.
 */
export interface EventStore {
  /**
   * Query events for a specific track within a transport bar range.
   * Returns events in engine-ready format (BBS time coordinates).
   * Handles clip looping, scene boundaries, and coordinate mapping internally.
   */
  query(trackId: string, barStart: number, barEnd: number): NoteEvent[]

  /**
   * Update a single clip's events. Does NOT trigger recompilation.
   * Internally updates the index for all bars where this clip appears.
   * O(clip events) -- proportional to the changed clip, not the entire song.
   */
  updateClip(clipId: string, events: ClipNoteEvent[]): void

  /**
   * Rebuild the full index from source data. Used on load, scene reorder,
   * or structural changes that affect bar offsets.
   */
  rebuild(source: unknown): void

  /**
   * Get the total bar count for the current arrangement.
   */
  totalBars(): number

  /**
   * Get chord information at a specific bar.
   */
  chordAt(bar: number): ChordSymbol | undefined

  /**
   * Per-track reactive version signal. Increments on updateClip().
   * StoreGenerator watches this to trigger invalidateImmediate() when
   * event data changes during playback.
   *
   * Optional — non-reactive EventStore implementations can omit this.
   */
  getTrackVersion?: (trackId: string) => Accessor<number>
}
