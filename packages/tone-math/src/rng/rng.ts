/**
 * Simple hash function to convert string seeds to numbers.
 * Uses cyrb53 algorithm for good distribution.
 */
function hashString(str: string): number {
  let h1 = 0xdeadbeef
  let h2 = 0x41c6ce57
  for (let i = 0; i < str.length; i++) {
    const ch = str.charCodeAt(i)
    h1 = Math.imul(h1 ^ ch, 2654435761)
    h2 = Math.imul(h2 ^ ch, 1597334677)
  }
  h1 =
    Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^
    Math.imul(h2 ^ (h2 >>> 13), 3266489909)
  h2 =
    Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^
    Math.imul(h1 ^ (h1 >>> 13), 3266489909)
  return 4294967296 * (2097151 & h2) + (h1 >>> 0)
}

/**
 * Mulberry32 PRNG - Fast 32-bit generator with good statistical properties.
 */
function mulberry32(seed: number): () => number {
  let state = seed
  return () => {
    state += 0x6d2b79f5
    let t = state
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/**
 * Seeded random number generator for deterministic generation.
 *
 * Why seeded RNG matters:
 * - Reproducibility: Same seed = same sequence
 * - Debugging: Can replay exact behavior by saving the seed
 * - Testing: Unit tests can assert deterministic behavior
 * - Isolation: Different systems can have independent RNG streams
 *
 * @example
 * ```ts
 * // Create with string seed
 * const rng = new Rng('neon-sunset-42')
 *
 * // Or with numeric seed
 * const rng2 = new Rng(12345)
 *
 * // Or auto-generate seed
 * const rng3 = new Rng()
 * console.log(rng3.seed) // Save this to reproduce later
 *
 * // Use it
 * const val = rng.next()           // 0-1 float
 * const item = rng.pick(['a', 'b']) // Random element
 * const intensity = rng.variant()   // -1 to 1
 * const bars = rng.range(8, 16)     // Integer in range
 * ```
 */
export class Rng {
  /** The seed used for this generator (for saving/reproducing) */
  public readonly seed: string

  private rng: () => number

  constructor(seed?: string | number) {
    // Convert or generate seed
    if (seed === undefined) {
      // Generate a random seed
      this.seed = Math.random().toString(36).substring(2, 10)
    } else if (typeof seed === 'number') {
      this.seed = seed.toString()
    } else {
      this.seed = seed
    }

    // Initialize the PRNG
    const numericSeed = hashString(this.seed)
    this.rng = mulberry32(numericSeed)
  }

  /**
   * Get next random float in range [0, 1).
   */
  next(): number {
    return this.rng()
  }

  /**
   * Get random integer in range [min, max] (inclusive).
   */
  range(min: number, max: number): number {
    return Math.floor(this.rng() * (max - min + 1)) + min
  }

  /**
   * Get random float in range [min, max].
   */
  rangeFloat(min: number, max: number): number {
    return this.rng() * (max - min) + min
  }

  /**
   * Pick random element from array.
   */
  pick<T>(items: readonly T[]): T {
    if (items.length === 0) {
      throw new Error('Cannot pick from empty array')
    }
    const index = Math.floor(this.rng() * items.length)
    return items[index] as T
  }

  /**
   * Pick random element using weighted probabilities.
   * Weights don't need to sum to 1 - they're normalized.
   */
  pickWeighted<T>(items: readonly T[], weights: readonly number[]): T {
    if (items.length === 0) {
      throw new Error('Cannot pick from empty array')
    }
    if (items.length !== weights.length) {
      throw new Error('Items and weights must have same length')
    }

    const totalWeight = weights.reduce((sum, w) => sum + w, 0)
    let roll = this.rng() * totalWeight
    for (let i = 0; i < items.length; i++) {
      const weight = weights[i] ?? 0
      roll -= weight
      if (roll <= 0) {
        return items[i] as T
      }
    }
    return items[items.length - 1] as T
  }

  /**
   * Get random value in range [-1, 1].
   * Useful for intensity/variant parameters.
   */
  variant(): number {
    return this.rng() * 2 - 1
  }

  /**
   * Get random value in range [-1, 1] biased toward 0.
   * Uses triangular distribution - values near 0 are more likely.
   */
  variantBiased(): number {
    // Average of two uniform randoms gives triangular distribution
    return this.rng() + this.rng() - 1
  }

  /**
   * Shuffle array in place (Fisher-Yates).
   */
  shuffle<T>(array: T[]): T[] {
    for (let i = array.length - 1; i > 0; i--) {
      const j = Math.floor(this.rng() * (i + 1))
      const temp = array[i]
      array[i] = array[j] as T
      array[j] = temp as T
    }
    return array
  }

  /**
   * Get a boolean with given probability of being true.
   */
  chance(probability: number): boolean {
    return this.rng() < probability
  }
}
