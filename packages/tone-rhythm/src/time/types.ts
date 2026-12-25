/**
 * Time-related types for tone-rhythm.
 *
 * @packageDocumentation
 */

/**
 * Fill density level type.
 */
export type FillDensity = 'low' | 'medium' | 'high'

/**
 * BBS (Bars-Beats-Steps) position representation.
 * All values are 0-indexed internally.
 */
export interface BBSPosition {
  /** 0-indexed bar number */
  bar: number
  /** 0-3 (quarter note within bar) */
  beat: number
  /** 0-3 (16th note within beat) */
  step: number
}
