/**
 * Global RNG Defaults
 *
 * Provides seeded global RNG instances for consistent default behavior.
 * Using a fixed seed ensures deterministic sequences across runs.
 *
 * For variety in production, consumers should create their own
 * `new Rng(uniqueSeed)` instances with appropriate seeds.
 */

import { Rng } from './rng.js'

/**
 * Global seeded RNG instance with fixed seed.
 * Provides deterministic sequences - same seed every time.
 * Good for testing and consistent behavior across runs.
 *
 * The seed keeps the package's old name, because a new seed would change the music.
 */
export const globalRng = new Rng('tone-core-default')
