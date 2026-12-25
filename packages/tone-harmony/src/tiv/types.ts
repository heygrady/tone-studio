/**
 * TIV (Tonal Interval Vector) type definitions.
 *
 * The TIV uses Discrete Fourier Transform to project pitch class sets
 * into 6-dimensional complex space for harmonic analysis.
 */

/**
 * Complex number representation.
 */
export interface Complex {
  re: number
  im: number
}

/**
 * Set of pitch classes (numbers 0-11).
 * Each number represents a pitch class: 0 = C, 1 = C#/Db, ..., 11 = B
 */
export type PitchClassSet = number[]

/**
 * Tonal Interval Vector - 6 complex components from DFT.
 *
 * Each component captures different interval relationships:
 * - m1: Minor 2nd / Major 7th relationships
 * - m2: Major 2nd / Minor 7th relationships
 * - m3: Minor 3rd / Major 6th relationships
 * - m4: Major 3rd / Minor 6th relationships
 * - m5: Perfect 4th / Perfect 5th relationships
 * - m6: Tritone relationships
 */
export interface TonalIntervalVector {
  m1: Complex
  m2: Complex
  m3: Complex
  m4: Complex
  m5: Complex
  m6: Complex
}

/**
 * Extracted harmonic features from a pitch set.
 */
export interface HarmonicFeatures {
  /** Harmonic tension (0-1) */
  tension: number
  /** Perceptual brightness (0-1) */
  brightness: number
  /** Harmonic complexity (0-1) */
  complexity: number
}
