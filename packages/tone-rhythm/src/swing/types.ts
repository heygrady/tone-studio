/**
 * Swing timing types.
 *
 * @packageDocumentation
 */

/**
 * Swing configuration.
 */
export interface SwingConfig {
  /** Swing amount 0-1 (0 = straight, 1 = full triplet) */
  amount: number
  /** Resolution (default: 16) */
  resolution?: number | undefined
}
