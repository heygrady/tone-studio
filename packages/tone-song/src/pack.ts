import type { StyleBlueprint } from './blueprints.js'
import type { FormName } from './forms.js'
import type { StyleName } from './reinterpretSheet.js'
import type { Library, SongSheet } from './types.js'

/** A pluggable, self-contained bundle of patterns, progressions, and sheets for a genre. */
export interface GenrePack {
  readonly name: string
  readonly library: Library
  readonly sheets: readonly SongSheet[]
  readonly defaultStyle: StyleName
  /** Optional style blueprint enabling third-party packs in `assembleSong`. */
  readonly blueprint?: StyleBlueprint
  /** Optional allowed macro-form blueprints for this genre pack. */
  readonly forms?: readonly FormName[]
}
