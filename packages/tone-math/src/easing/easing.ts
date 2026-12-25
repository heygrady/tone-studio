import { createBezierEasing } from './bezier.js'
import { EASING_PRESETS, linear } from './presets.js'
import type {
  BezierTuple,
  EasingFunction,
  EasingPreset,
  EasingType,
} from './types.js'

/**
 * Get an easing function from a preset name or Bezier tuple.
 *
 * @param easing - Preset name or [x1, y1, x2, y2] Bezier points
 * @returns Easing function
 *
 * @example
 * ```ts
 * const ease = getEasingFunction('cubicInOut')
 * const custom = getEasingFunction([0.42, 0, 0.58, 1])
 * ```
 */
export function getEasingFunction(
  easing: EasingType | undefined
): EasingFunction {
  if (easing === undefined) return linear

  if (Array.isArray(easing)) {
    return createBezierEasing(easing as BezierTuple)
  }

  return EASING_PRESETS[easing as EasingPreset] ?? linear
}

/**
 * Apply easing to a value.
 *
 * @param value - Input value (0-1)
 * @param easing - Easing type
 * @returns Eased value
 */
export function applyEasing(value: number, easing: EasingType): number {
  const fn = getEasingFunction(easing)
  return fn(value)
}
