/**
 * Musical time signature.
 *
 * Defines the metrical structure of the composition.
 *
 * @example
 * ```ts
 * // 4/4 time (common time)
 * const standard: TimeSignature = { numerator: 4, denominator: 4 }
 *
 * // 3/4 time (waltz)
 * const waltz: TimeSignature = { numerator: 3, denominator: 4 }
 *
 * // 6/8 time (compound duple)
 * const compound: TimeSignature = { numerator: 6, denominator: 8 }
 * ```
 */
export interface TimeSignature {
  /** Number of beats per bar (e.g., 4 in 4/4, 3 in 3/4, 6 in 6/8) */
  numerator: number
  /** Beat unit as a note value (4 = quarter note, 8 = eighth note) */
  denominator: number
}

/**
 * Musical position in bars, beats, sixteenths.
 */
export interface MusicalPosition {
  bar: number
  beat: number
  sixteenth: number
}
