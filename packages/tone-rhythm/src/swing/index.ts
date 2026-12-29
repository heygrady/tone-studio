/**
 * Swing domain - shuffle and triplet timing.
 *
 * Provides swing (shuffle) timing by delaying off-beat positions
 * to create a lopsided, groovy feel.
 *
 * @packageDocumentation
 */

export {
  applySwing,
  getSwingPositions,
  type SwingMeter,
  swingOffset,
} from './offset.js'
export type { SwingConfig } from './types.js'
