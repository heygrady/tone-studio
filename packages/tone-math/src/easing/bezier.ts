import type { BezierTuple, EasingFunction } from './types.js'

/**
 * Create a cubic bezier easing function.
 * Based on CSS cubic-bezier timing function.
 *
 * @param points - [x1, y1, x2, y2] control points
 * @returns Easing function
 *
 * @example
 * ```ts
 * const ease = createBezierEasing([0.42, 0, 0.58, 1]) // ease-in-out
 * const value = ease(0.5) // ~0.5
 * ```
 */
export function createBezierEasing(points: BezierTuple): EasingFunction {
  const [x1, y1, x2, y2] = points

  // Newton-Raphson iteration to find t for given x
  const sampleCurveX = (t: number) =>
    ((1 - 3 * x2 + 3 * x1) * t + (3 * x2 - 6 * x1)) * t * t + 3 * x1 * t

  const sampleCurveY = (t: number) =>
    ((1 - 3 * y2 + 3 * y1) * t + (3 * y2 - 6 * y1)) * t * t + 3 * y1 * t

  const sampleCurveDerivativeX = (t: number) =>
    3 * (1 - 3 * x2 + 3 * x1) * t * t + 2 * (3 * x2 - 6 * x1) * t + 3 * x1

  const solveCurveX = (x: number, epsilon = 1e-6): number => {
    let t0 = 0
    let t1 = 1
    let t = x

    // Newton-Raphson iteration
    for (let i = 0; i < 8; i++) {
      const x2Diff = sampleCurveX(t) - x
      if (Math.abs(x2Diff) < epsilon) return t
      const d2 = sampleCurveDerivativeX(t)
      if (Math.abs(d2) < 1e-6) break
      t = t - x2Diff / d2
    }

    // Fall back to binary subdivision
    while (t0 < t1) {
      const xMid = sampleCurveX(t)
      if (Math.abs(xMid - x) < epsilon) return t
      if (x > xMid) t0 = t
      else t1 = t
      t = (t1 - t0) * 0.5 + t0
    }

    return t
  }

  return (t: number): number => {
    if (t <= 0) return 0
    if (t >= 1) return 1
    return sampleCurveY(solveCurveX(t))
  }
}

/**
 * Common CSS easing bezier presets.
 */
export const BEZIER_PRESETS = {
  /** CSS ease */
  ease: [0.25, 0.1, 0.25, 1.0] as BezierTuple,
  /** CSS ease-in */
  easeIn: [0.42, 0, 1.0, 1.0] as BezierTuple,
  /** CSS ease-out */
  easeOut: [0, 0, 0.58, 1.0] as BezierTuple,
  /** CSS ease-in-out */
  easeInOut: [0.42, 0, 0.58, 1.0] as BezierTuple,
} as const
