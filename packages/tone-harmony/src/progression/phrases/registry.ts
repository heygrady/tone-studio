/**
 * PhraseRegistry - Collection of pre-curated chord progressions.
 *
 * Provides storage and retrieval of harmonic phrases with feature-based
 * searching and filtering.
 */

import { featureDistance, type HarmonicFeatures } from '../../tiv'
import type { HarmonicPhraseEntry, PhraseSearchOptions } from './types'

/**
 * PhraseRegistry - Collection of pre-curated chord progressions.
 *
 * Stores harmonic phrases and provides search functionality based on
 * feature distance, tags, and style.
 *
 * @example
 * const registry = new PhraseRegistry()
 *
 * registry.register({
 *   progression: ['I', 'V', 'vi', 'IV'],
 *   features: { tension: 0.3, brightness: 0.8, complexity: 0.4 },
 *   metadata: { name: 'Pop Progression', style: 'pop' }
 * })
 *
 * const matches = registry.findByFeatures(
 *   { tension: 0.3, brightness: 0.8, complexity: 0.4 },
 *   { maxResults: 5 }
 * )
 */
export class PhraseRegistry {
  private phrases: Map<string, HarmonicPhraseEntry> = new Map()
  private phraseList: HarmonicPhraseEntry[] = []

  /**
   * Register a single phrase.
   *
   * @param phrase - Phrase to register
   */
  register(phrase: HarmonicPhraseEntry): void {
    const id = phrase.id ?? this.generateId(phrase)
    const entryWithId = { ...phrase, id }
    this.phrases.set(id, entryWithId)
    this.phraseList.push(entryWithId)
  }

  /**
   * Register multiple phrases.
   *
   * @param phrases - Array of phrases to register
   */
  registerMany(phrases: HarmonicPhraseEntry[]): void {
    for (const phrase of phrases) {
      this.register(phrase)
    }
  }

  /**
   * Get a phrase by ID.
   *
   * @param id - Phrase ID
   * @returns Phrase or undefined if not found
   */
  get(id: string): HarmonicPhraseEntry | undefined {
    return this.phrases.get(id)
  }

  /**
   * Check if a phrase exists by ID.
   *
   * @param id - Phrase ID
   * @returns True if phrase exists
   */
  has(id: string): boolean {
    return this.phrases.has(id)
  }

  /**
   * Get all registered phrases.
   *
   * @returns Copy of all phrases
   */
  all(): HarmonicPhraseEntry[] {
    return [...this.phraseList]
  }

  /**
   * Get the number of registered phrases.
   *
   * @returns Number of phrases
   */
  size(): number {
    return this.phrases.size
  }

  /**
   * Clear all registered phrases.
   */
  clear(): void {
    this.phrases.clear()
    this.phraseList = []
  }

  /**
   * Find the nearest phrase to target features.
   *
   * @param target - Target harmonic features
   * @returns Closest phrase or undefined if registry is empty
   */
  findNearest(target: HarmonicFeatures): HarmonicPhraseEntry | undefined {
    const results = this.findByFeatures(target, { maxResults: 1 })
    return results[0]
  }

  /**
   * Find phrases within a distance threshold.
   *
   * @param target - Target harmonic features
   * @param radius - Maximum feature distance
   * @returns Array of phrases within radius
   */
  findWithinRadius(
    target: HarmonicFeatures,
    radius: number
  ): HarmonicPhraseEntry[] {
    return this.findByFeatures(target, { maxDistance: radius })
  }

  /**
   * Find phrases matching target features.
   *
   * Results are sorted by feature distance (closest first).
   *
   * @param target - Target harmonic features
   * @param options - Search options
   * @returns Array of matching phrases
   */
  findByFeatures(
    target: HarmonicFeatures,
    options: PhraseSearchOptions = {}
  ): HarmonicPhraseEntry[] {
    const { maxResults = 10, maxDistance = Infinity, tags, style } = options

    let candidates = this.phraseList

    // Filter by tags (any match)
    if (tags && tags.length > 0) {
      candidates = candidates.filter((p) =>
        tags.some((tag) => p.metadata?.tags?.includes(tag))
      )
    }

    // Filter by style (exact match)
    if (style) {
      candidates = candidates.filter((p) => p.metadata?.style === style)
    }

    // Score by feature distance
    const scored = candidates.map((phrase) => ({
      phrase,
      distance: featureDistance(phrase.features, target),
    }))

    // Filter by max distance
    const filtered = scored.filter((s) => s.distance <= maxDistance)

    // Sort by distance (closest first)
    filtered.sort((a, b) => a.distance - b.distance)

    // Return top results
    return filtered.slice(0, maxResults).map((s) => s.phrase)
  }

  /**
   * Find phrases by tag.
   *
   * @param tag - Tag to search for
   * @returns Array of phrases with the tag
   */
  findByTag(tag: string): HarmonicPhraseEntry[] {
    return this.phraseList.filter((p) => p.metadata?.tags?.includes(tag))
  }

  /**
   * Find phrases by style.
   *
   * @param style - Style to search for
   * @returns Array of phrases with the style
   */
  findByStyle(style: string): HarmonicPhraseEntry[] {
    return this.phraseList.filter((p) => p.metadata?.style === style)
  }

  /**
   * Generate a unique ID for a phrase.
   *
   * @param phrase - Phrase to generate ID for
   * @returns Generated ID
   */
  private generateId(phrase: HarmonicPhraseEntry): string {
    const progression = phrase.progression.join('-')
    const style = phrase.metadata?.style ?? 'default'
    return `${style}-${progression}`
  }
}

/**
 * Global phrase registry singleton.
 *
 * Pre-populated with standard phrases when the phrases module is imported.
 */
export const globalPhraseRegistry = new PhraseRegistry()
