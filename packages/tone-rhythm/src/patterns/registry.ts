/**
 * Pattern registry for vector-based pattern selection.
 *
 * Uses Euclidean distance in 3D feature space (density, variation, syncopation).
 *
 * @packageDocumentation
 */

import {
  featureDistance,
  type PatternEntry,
  type PatternFeatures,
} from './types.js'

/**
 * Pattern Registry for vector-based pattern selection.
 *
 * Stores pattern entries and provides nearest-neighbor lookup
 * based on feature vectors (density, variation, syncopation).
 *
 * @example
 * ```ts
 * const registry = new PatternRegistry()
 * registry.register({
 *   id: 'kick-four-on-floor',
 *   features: { density: 0.25, variation: 0, syncopation: 0 },
 *   grid: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0],
 * })
 *
 * const match = registry.findNearest({ density: 0.3, variation: 0, syncopation: 0 })
 * ```
 */
export class PatternRegistry {
  private patterns: Map<string, PatternEntry> = new Map()

  /**
   * Register one or more patterns.
   *
   * @param pattern - Single pattern or array of patterns to register
   */
  register(pattern: PatternEntry | PatternEntry[]): void {
    const patterns = Array.isArray(pattern) ? pattern : [pattern]
    for (const p of patterns) {
      this.patterns.set(p.id, p)
    }
  }

  /**
   * Get a pattern by ID.
   *
   * @param id - Pattern ID
   * @returns Pattern entry or undefined if not found
   */
  get(id: string): PatternEntry | undefined {
    return this.patterns.get(id)
  }

  /**
   * Check if a pattern exists.
   *
   * @param id - Pattern ID
   * @returns true if pattern exists
   */
  has(id: string): boolean {
    return this.patterns.has(id)
  }

  /**
   * Get all registered patterns.
   *
   * @returns Array of all pattern entries
   */
  all(): PatternEntry[] {
    return Array.from(this.patterns.values())
  }

  /**
   * Get the number of registered patterns.
   *
   * @returns Number of patterns
   */
  size(): number {
    return this.patterns.size
  }

  /**
   * Find the nearest pattern to a target feature vector.
   *
   * Uses Euclidean distance in 3D feature space.
   *
   * @param target - Target feature vector
   * @returns Nearest pattern entry or undefined if registry is empty
   */
  findNearest(target: PatternFeatures): PatternEntry | undefined {
    if (this.patterns.size === 0) return undefined

    let nearest: PatternEntry | undefined
    let minDistance = Number.POSITIVE_INFINITY

    for (const pattern of this.patterns.values()) {
      const distance = featureDistance(target, pattern.features)
      if (distance < minDistance) {
        minDistance = distance
        nearest = pattern
      }
    }

    return nearest
  }

  /**
   * Find all patterns within a distance threshold.
   *
   * @param target - Target feature vector
   * @param radius - Maximum distance threshold
   * @returns Array of patterns within the radius, sorted by distance
   */
  findWithinRadius(target: PatternFeatures, radius: number): PatternEntry[] {
    const results: Array<{ pattern: PatternEntry; distance: number }> = []

    for (const pattern of this.patterns.values()) {
      const distance = featureDistance(target, pattern.features)
      if (distance <= radius) {
        results.push({ pattern, distance })
      }
    }

    // Sort by distance (closest first)
    results.sort((a, b) => a.distance - b.distance)

    return results.map((r) => r.pattern)
  }

  /**
   * Clear all patterns.
   */
  clear(): void {
    this.patterns.clear()
  }
}

/**
 * Global pattern registry instance.
 *
 * Pre-populated with common drum and melodic patterns.
 * Can be used directly or create your own PatternRegistry instance.
 */
export const globalPatternRegistry = new PatternRegistry()
