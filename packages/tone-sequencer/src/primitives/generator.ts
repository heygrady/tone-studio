import type { NoteEvent } from './types.js'

// Pure function signature for the internal logic (optional helper)
export type GeneratorFn = (context: GeneratorContext) => NoteEvent[]

export interface GeneratorContext {
  barStart: number
  barEnd: number
}
