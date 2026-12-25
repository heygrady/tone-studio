/**
 * Phrase types for pre-curated chord progressions.
 *
 * Provides types for storing, searching, and selecting harmonic phrases
 * based on their features (tension, brightness, complexity).
 */

import type { HarmonicFeatures } from '../../tiv'

/**
 * Roman numeral chord symbols.
 *
 * Supports standard diatonic numerals, seventh chords, and borrowed chords.
 */
export type ChordNumeral =
  | 'I'
  | 'i'
  | 'II'
  | 'ii'
  | 'III'
  | 'iii'
  | 'IV'
  | 'iv'
  | 'V'
  | 'v'
  | 'VI'
  | 'vi'
  | 'VII'
  | 'vii'
  | 'vii°'
  | 'I7'
  | 'i7'
  | 'IV7'
  | 'V7'
  | 'ii7'
  | 'iii7'
  | 'vi7'
  | 'vii°7'
  | 'bIII'
  | 'bVI'
  | 'bVII'

/**
 * Harmonic phrase entry.
 *
 * Stores a chord progression along with its pre-computed harmonic features
 * and optional metadata for categorization.
 */
export interface HarmonicPhraseEntry {
  /** Unique identifier (auto-generated if not provided) */
  id?: string | undefined
  /** Chord progression as roman numerals */
  progression: ChordNumeral[]
  /** Pre-computed harmonic features (tension, brightness, complexity) */
  features: HarmonicFeatures
  /** Optional metadata for categorization */
  metadata?:
    | {
        /** Human-readable name */
        name?: string | undefined
        /** Musical style (e.g., 'pop', 'synthwave', 'darkwave') */
        style?: string | undefined
        /** Searchable tags */
        tags?: string[] | undefined
        /** Cadence type (e.g., 'authentic', 'plagal', 'deceptive') */
        cadence?: string | undefined
      }
    | undefined
}

/**
 * Composition macros for phrase selection.
 *
 * High-level parameters that influence phrase selection by adjusting
 * target harmonic features.
 */
export interface CompositionMacros {
  /** Target tension level (0-1) */
  tension?: number
  /** Target brightness level (0-1) */
  brightness?: number
  /** Target energy level (0-1), affects complexity */
  energy?: number
}

/**
 * Options for searching phrases.
 */
export interface PhraseSearchOptions {
  /** Maximum number of results to return (default: 10) */
  maxResults?: number
  /** Maximum feature distance for matching (default: 1) */
  maxDistance?: number
  /** Filter by required tags (any match) */
  tags?: string[]
  /** Filter by exact style match */
  style?: string
}
