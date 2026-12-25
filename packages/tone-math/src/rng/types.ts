/**
 * Interface for random number generation.
 *
 * Used by both tone-harmony and tone-rhythm for weighted selection.
 */
export interface RNG {
  /** Get next random number in [0, 1) */
  next(): number
}
