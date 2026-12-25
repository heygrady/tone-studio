/**
 * CASM (Chord/Scale Mapping) Types
 *
 * CASM adapts melodic patterns to harmonic context through transposition
 * and snapping to scale/chord tones.
 */

/**
 * Transpose mode for pattern adaptation.
 */
export type TransposeMode =
  | 'root-trans' // Bass follows chord roots
  | 'root-fixed' // Bass anchored on tonic
  | 'guitar' // Strum-style (cycle chord tones)

/**
 * Direction for scale snapping.
 */
export type SnapDirection = 'up' | 'down' | 'nearest'

/**
 * Chord voicing for CASM operations.
 */
export interface CasmChordVoicing {
  root: number // Root pitch class (0-11)
  intervals: number[] // Intervals from root
}

/**
 * Note event for pattern data.
 */
export interface CasmNoteEvent {
  pitch: number
  time: number
  duration: number
  velocity: number
}

/**
 * Scale definition for CASM.
 */
export interface CasmScale {
  root: number // Root pitch class
  intervals: number[] // Scale intervals
}

/**
 * Pattern data for transposition.
 */
export interface PatternData {
  events: CasmNoteEvent[]
}
