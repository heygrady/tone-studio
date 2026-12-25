/**
 * Velocity curve utilities
 *
 * Pure functions for shaping MIDI velocity values to achieve
 * musical dynamics and expression.
 */

import type { MidiVelocity } from '../types'

/**
 * Velocity curve function type
 *
 * A function that transforms an input velocity to an output velocity.
 * Used for shaping MIDI velocity response.
 */
export type VelocityCurve = (input: MidiVelocity) => MidiVelocity

/**
 * Linear velocity curve (identity function)
 *
 * Output equals input - no transformation applied.
 *
 * @param velocity - Input velocity (0-127)
 * @returns Same velocity value
 *
 * @example
 * ```typescript
 * velocityCurveLinear(64 as MidiVelocity)  // 64
 * velocityCurveLinear(100 as MidiVelocity) // 100
 * ```
 */
export function velocityCurveLinear(velocity: MidiVelocity): MidiVelocity {
  return velocity
}

/**
 * Exponential velocity curve
 *
 * Makes softer velocities even softer and harder velocities harder.
 * Good for keyboard-style dynamics with increased dynamic range.
 *
 * Formula: v_out = 127 * (v_in / 127) ^ exponent
 *
 * @param velocity - Input velocity (0-127)
 * @param exponent - Curve strength (default: 2.0)
 *   - exponent > 1: More dynamic range (softer soft, louder loud)
 *   - exponent < 1: Less dynamic range (compressed)
 *   - exponent = 1: Linear (no change)
 * @returns Transformed velocity (0-127)
 *
 * @example
 * ```typescript
 * // Default keyboard response (velocity^2)
 * velocityCurveExponential(64 as MidiVelocity)
 * // ~32 (softer)
 *
 * // Aggressive curve
 * velocityCurveExponential(64 as MidiVelocity, 3.0)
 * // ~16 (much softer)
 * ```
 */
export function velocityCurveExponential(
  velocity: MidiVelocity,
  exponent = 2.0
): MidiVelocity {
  // Normalize to 0-1, apply exponent, scale back to 0-127
  const normalized = velocity / 127
  const curved = normalized ** exponent
  const scaled = Math.round(curved * 127)

  // Clamp to valid range
  return Math.max(0, Math.min(127, scaled)) as MidiVelocity
}

/**
 * Logarithmic velocity curve
 *
 * Compresses dynamic range - makes soft notes louder, loud notes softer.
 * Good for drum pads and sample triggering where consistent volume is desired.
 *
 * Formula: v_out = 127 * log(1 + v_in * strength) / log(1 + 127 * strength)
 *
 * @param velocity - Input velocity (0-127)
 * @param strength - Compression strength (default: 0.5)
 *   - Higher values = more compression
 *   - Lower values = less compression
 * @returns Transformed velocity (0-127)
 *
 * @example
 * ```typescript
 * // Moderate compression (good for drums)
 * velocityCurveLogarithmic(32 as MidiVelocity)
 * // ~65 (soft note made louder)
 *
 * velocityCurveLogarithmic(100 as MidiVelocity)
 * // ~90 (loud note made softer)
 * ```
 */
export function velocityCurveLogarithmic(
  velocity: MidiVelocity,
  strength = 0.5
): MidiVelocity {
  // Logarithmic compression
  const numerator = Math.log(1 + velocity * strength)
  const denominator = Math.log(1 + 127 * strength)
  const curved = numerator / denominator
  const scaled = Math.round(curved * 127)

  // Clamp to valid range
  return Math.max(0, Math.min(127, scaled)) as MidiVelocity
}

/**
 * Custom velocity curve from lookup table
 *
 * Allows arbitrary velocity mapping using a 128-value lookup table.
 * Useful for loading velocity curves from MIDI controllers or files.
 *
 * @param velocity - Input velocity (0-127)
 * @param curve - Lookup table with 128 values (0-127 for each input)
 * @returns Mapped velocity from lookup table
 * @throws Error if curve table is invalid
 *
 * @example
 * ```typescript
 * // Create inverse curve (high input → low output)
 * const inverseCurve = Array.from(
 *   { length: 128 },
 *   (_, i) => 127 - i
 * )
 *
 * velocityCurveCustom(100 as MidiVelocity, inverseCurve)
 * // 27 (inverted)
 * ```
 */
export function velocityCurveCustom(
  velocity: MidiVelocity,
  curve: ReadonlyArray<number>
): MidiVelocity {
  // Validate curve table
  if (curve.length !== 128) {
    throw new Error(`Velocity curve must have 128 values, got ${curve.length}`)
  }

  // Lookup value
  const value = curve[velocity]

  if (value === undefined) {
    throw new Error(`Invalid velocity index: ${velocity}`)
  }

  // Validate and clamp value
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new Error(`Invalid curve value at index ${velocity}: ${value}`)
  }

  const clamped = Math.max(0, Math.min(127, Math.round(value)))
  return clamped as MidiVelocity
}

/**
 * Apply velocity offset and scale transformation
 *
 * Useful for humanization (random offset) and dynamics adjustment (scale).
 *
 * Formula: v_out = clamp((v_in + offset) * scale, 0, 127)
 *
 * @param velocity - Input velocity (0-127)
 * @param offset - Value to add/subtract (default: 0)
 * @param scale - Multiplication factor (default: 1.0)
 *   - scale > 1: Increase dynamics
 *   - scale < 1: Decrease dynamics
 * @returns Transformed velocity (clamped to 0-127)
 *
 * @example
 * ```typescript
 * // Add offset (humanization)
 * velocityTransform(64 as MidiVelocity, 10)
 * // 74
 *
 * // Scale down (reduce dynamics)
 * velocityTransform(100 as MidiVelocity, 0, 0.5)
 * // 50
 *
 * // Combine offset and scale
 * velocityTransform(64 as MidiVelocity, -10, 1.5)
 * // 81 (clamped)
 * ```
 */
export function velocityTransform(
  velocity: MidiVelocity,
  offset = 0,
  scale = 1.0
): MidiVelocity {
  // Apply offset and scale
  const transformed = (velocity + offset) * scale
  const rounded = Math.round(transformed)

  // Clamp to valid range
  return Math.max(0, Math.min(127, rounded)) as MidiVelocity
}
