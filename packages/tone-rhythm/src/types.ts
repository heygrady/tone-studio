/**
 * Core types for tone-rhythm.
 *
 * @packageDocumentation
 */

/**
 * A single step in a rhythm template.
 */
export interface RhythmStep {
  /** 0-15, which 16th note position in the bar */
  step: number
  /** Length in 16th notes (1=16n, 2=8n, 4=4n, etc.) */
  duration: number
  /** Strong beat flag (for velocity/articulation emphasis) */
  isStrong: boolean
  /** Explicit rest that humanization can't override */
  isRest?: boolean | undefined
}
