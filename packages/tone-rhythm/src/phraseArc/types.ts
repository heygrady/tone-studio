/**
 * Phrase arc types for rhythm modulation across multi-bar phrases.
 *
 * @packageDocumentation
 */

/**
 * The four regions of a phrase arc.
 * - establish: First bar, setting the groove (stable)
 * - build: Second bar, increasing tension
 * - peak: Third bar, highest energy
 * - transition: Fourth bar, preparing for next phrase
 */
export type PhraseRegion = 'establish' | 'build' | 'peak' | 'transition'

/**
 * Modulation values for a point in the phrase arc.
 */
export interface PhraseArcModulation {
  /** Current region of the phrase */
  region: PhraseRegion
  /** Density multiplier (0.8-1.2) */
  densityModulation: number
  /** Velocity multiplier (0.9-1.1) */
  velocityModulation: number
  /** Progress within current region (0-1) */
  regionProgress: number
  /** Progress within entire phrase (0-1) */
  phraseProgress: number
}

/**
 * Configuration for phrase arc behavior.
 */
export interface PhraseArcConfig {
  /** Length of phrase in bars (default: 4) */
  phraseLength?: number | undefined
  /** Density range [min, max] (default: [0.8, 1.2]) */
  densityRange?: [number, number] | undefined
  /** Velocity range [min, max] (default: [0.9, 1.1]) */
  velocityRange?: [number, number] | undefined
}
