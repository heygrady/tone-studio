/**
 * Velocity curves for natural-sounding rhythm patterns.
 *
 * @packageDocumentation
 */

import type { VelocityCurve } from './types.js'

/**
 * Strong-Weak-Medium-Weak velocity curve for 16th notes.
 * Prevents "machine gun" effect by varying velocity across a bar.
 *
 * Each beat follows the SWMW pattern:
 * - Strong (1st 16th): Full velocity
 * - Weak (2nd 16th): Half velocity
 * - Medium (3rd 16th): 3/4 velocity
 * - Weak (4th 16th): Half velocity
 *
 * The strong beats also decrease slightly across the bar for natural feel.
 */
export const VELOCITY_CURVE_SWMW: VelocityCurve = [
  1.0,
  0.5,
  0.75,
  0.5, // Beat 1
  0.9,
  0.5,
  0.7,
  0.5, // Beat 2
  0.95,
  0.5,
  0.75,
  0.5, // Beat 3
  0.85,
  0.5,
  0.7,
  0.5, // Beat 4
] as const

/**
 * Flat velocity curve for sparse/ambient patterns.
 * All steps have the same velocity (0.8).
 */
export const VELOCITY_CURVE_FLAT: VelocityCurve = [
  0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8,
  0.8,
] as const

/**
 * Get synthwave velocity curve value for a step.
 * Uses the SWMW curve with wrapping for positions > 15.
 *
 * @param step - The step position (0-based)
 * @returns The velocity value (0-1)
 */
export function getSynthwaveVelocityCurve(step: number): number {
  // Handle negative values by wrapping
  const normalizedStep = ((step % 16) + 16) % 16
  return VELOCITY_CURVE_SWMW[normalizedStep] ?? 0.8
}

/**
 * Get velocity from a custom curve.
 * Wraps around for positions beyond curve length.
 *
 * @param curve - The velocity curve array
 * @param step - The step position (0-based)
 * @returns The velocity value (0-1)
 */
export function getVelocityFromCurve(
  curve: VelocityCurve,
  step: number
): number {
  if (curve.length === 0) {
    return 0.8 // Default fallback
  }
  // Handle negative values by wrapping
  const normalizedStep = ((step % curve.length) + curve.length) % curve.length
  return curve[normalizedStep] ?? 0.8
}
