import type { NoteEvent } from './types.js'

export type TransformFn = (events: NoteEvent[]) => NoteEvent[]

export interface TransformerEntry {
  priority: number
  index: number
  transform: TransformFn
}

// Registry stores the logic by ID
export type TransformerRegistry = Map<symbol, TransformerEntry>

// The primitive contract
export interface TransformerMarker {
  transformerId: symbol
}
