/**
 * Graph-based chord progression types.
 *
 * Types for building and traversing harmonic graphs.
 */

import type { HarmonicFeatures } from '../../tiv'

/**
 * Chord node in the graph.
 */
export interface ChordNode {
  /** Unique identifier (roman numeral) */
  id: string
  /** Harmonic features from TIV analysis */
  features: HarmonicFeatures
}

/**
 * Edge between chords.
 */
export interface ChordEdge {
  /** Target chord ID */
  to: string
  /** Transition weight (higher = more likely) */
  weight: number
}

/**
 * Complete chord graph.
 */
export interface ChordGraph {
  /** Chord nodes indexed by ID */
  nodes: Map<string, ChordNode>
  /** Outgoing edges indexed by source chord ID */
  edges: Map<string, ChordEdge[]>
}

/**
 * Raw topology data format.
 *
 * Used to define chord graphs in a simple object format
 * before converting to the full ChordGraph structure.
 */
export type RawTopology = Record<
  string,
  {
    quality: string
    edges: string[]
  }
>

/**
 * Harmonic function classification.
 *
 * - tonic: Home/rest (I, i, vi)
 * - subdominant: Pre-dominant tension (IV, ii)
 * - dominant: Strong pull to tonic (V, vii°)
 * - passing: Transitional chords
 */
export type HarmonicFunction = 'tonic' | 'subdominant' | 'dominant' | 'passing'

/**
 * Validation result for graph connectivity.
 */
export interface ValidationResult {
  /** Whether validation passed */
  valid: boolean
  /** List of error messages */
  errors: string[]
}

// Note: RNG interface is in @heygrady/tone-math - consumers import directly
