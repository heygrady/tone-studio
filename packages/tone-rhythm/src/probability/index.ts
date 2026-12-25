/**
 * Probability module for rhythm generation.
 *
 * Note: Rng is NOT re-exported. Import from @heygrady/tone-math directly.
 *
 * @example
 * ```typescript
 * import { Rng } from '@heygrady/tone-math'
 * import { shouldTrigger, gridFromPattern } from '@heygrady/tone-rhythm'
 *
 * const rng = new Rng('my-seed')
 * const grid = gridFromPattern('x...x...x...x...')
 *
 * if (shouldTrigger(grid[0], rng)) {
 *   // Play note
 * }
 * ```
 *
 * @packageDocumentation
 */

export {
  DRUM_PATTERNS,
  getProbability,
  gridFromPattern,
  interpolateGrids,
  shouldTrigger,
  shouldTriggerStep,
} from './grid.js'
export type { ProbabilityGrid } from './types.js'
