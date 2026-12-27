import type { StyleName } from './reinterpretSheet.js'
import type { Library, SongSheet } from './types.js'

/** A pluggable, self-contained bundle of patterns, progressions, and sheets for a genre. */
export interface GenrePack {
  readonly name: string
  readonly library: Library
  readonly sheets: readonly SongSheet[]
  readonly defaultStyle: StyleName
}
