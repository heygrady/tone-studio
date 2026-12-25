import type { EasingFunction, EasingPreset } from './types.js'

/**
 * Linear easing (no easing).
 */
export const linear: EasingFunction = (t) => t

// Quadratic
export const quadIn: EasingFunction = (t) => t * t
export const quadOut: EasingFunction = (t) => t * (2 - t)
export const quadInOut: EasingFunction = (t) =>
  t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t

// Cubic
export const cubicIn: EasingFunction = (t) => t * t * t
export const cubicOut: EasingFunction = (t) => {
  const t1 = t - 1
  return t1 * t1 * t1 + 1
}
export const cubicInOut: EasingFunction = (t) =>
  t < 0.5 ? 4 * t * t * t : (t - 1) * (2 * t - 2) * (2 * t - 2) + 1

// Polynomial (exponent 3)
export const polyIn: EasingFunction = (t) => t ** 3
export const polyOut: EasingFunction = (t) => 1 - (1 - t) ** 3
export const polyInOut: EasingFunction = (t) =>
  t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2

// Sine
export const sineIn: EasingFunction = (t) => 1 - Math.cos((t * Math.PI) / 2)
export const sineOut: EasingFunction = (t) => Math.sin((t * Math.PI) / 2)
export const sineInOut: EasingFunction = (t) => -(Math.cos(Math.PI * t) - 1) / 2

// Exponential
export const expoIn: EasingFunction = (t) => (t === 0 ? 0 : 2 ** (10 * t - 10))
export const expoOut: EasingFunction = (t) => (t === 1 ? 1 : 1 - 2 ** (-10 * t))
export const expoInOut: EasingFunction = (t) =>
  t === 0
    ? 0
    : t === 1
      ? 1
      : t < 0.5
        ? 2 ** (20 * t - 10) / 2
        : (2 - 2 ** (-20 * t + 10)) / 2

// Circle
export const circleIn: EasingFunction = (t) => 1 - Math.sqrt(1 - t * t)
export const circleOut: EasingFunction = (t) => {
  const t1 = t - 1
  return Math.sqrt(1 - t1 * t1)
}
export const circleInOut: EasingFunction = (t) =>
  t < 0.5
    ? (1 - Math.sqrt(1 - 4 * t * t)) / 2
    : (Math.sqrt(1 - (-2 * t + 2) ** 2) + 1) / 2

// Elastic
const c4 = (2 * Math.PI) / 3
const c5 = (2 * Math.PI) / 4.5
export const elasticIn: EasingFunction = (t) =>
  t === 0
    ? 0
    : t === 1
      ? 1
      : -(2 ** (10 * t - 10)) * Math.sin((t * 10 - 10.75) * c4)
export const elasticOut: EasingFunction = (t) =>
  t === 0
    ? 0
    : t === 1
      ? 1
      : 2 ** (-10 * t) * Math.sin((t * 10 - 0.75) * c4) + 1
export const elasticInOut: EasingFunction = (t) =>
  t === 0
    ? 0
    : t === 1
      ? 1
      : t < 0.5
        ? -(2 ** (20 * t - 10) * Math.sin((20 * t - 11.125) * c5)) / 2
        : (2 ** (-20 * t + 10) * Math.sin((20 * t - 11.125) * c5)) / 2 + 1

// Back (overshoot)
const c1 = 1.70158
const c2 = c1 * 1.525
const c3 = c1 + 1
export const backIn: EasingFunction = (t) => c3 * t * t * t - c1 * t * t
export const backOut: EasingFunction = (t) =>
  1 + c3 * (t - 1) ** 3 + c1 * (t - 1) ** 2
export const backInOut: EasingFunction = (t) =>
  t < 0.5
    ? ((2 * t) ** 2 * ((c2 + 1) * 2 * t - c2)) / 2
    : ((2 * t - 2) ** 2 * ((c2 + 1) * (t * 2 - 2) + c2) + 2) / 2

// Bounce
const bounceOutImpl: EasingFunction = (t) => {
  const n1 = 7.5625
  const d1 = 2.75
  if (t < 1 / d1) return n1 * t * t
  if (t < 2 / d1) {
    const t2 = t - 1.5 / d1
    return n1 * t2 * t2 + 0.75
  }
  if (t < 2.5 / d1) {
    const t2 = t - 2.25 / d1
    return n1 * t2 * t2 + 0.9375
  }
  const t2 = t - 2.625 / d1
  return n1 * t2 * t2 + 0.984375
}
export const bounceOut: EasingFunction = bounceOutImpl
export const bounceIn: EasingFunction = (t) => 1 - bounceOutImpl(1 - t)
export const bounceInOut: EasingFunction = (t) =>
  t < 0.5
    ? (1 - bounceOutImpl(1 - 2 * t)) / 2
    : (1 + bounceOutImpl(2 * t - 1)) / 2

/**
 * Map of all preset easing functions.
 */
export const EASING_PRESETS: Record<EasingPreset, EasingFunction> = {
  linear,
  quadIn,
  quadOut,
  quadInOut,
  cubicIn,
  cubicOut,
  cubicInOut,
  polyIn,
  polyOut,
  polyInOut,
  sineIn,
  sineOut,
  sineInOut,
  expoIn,
  expoOut,
  expoInOut,
  circleIn,
  circleOut,
  circleInOut,
  elasticIn,
  elasticOut,
  elasticInOut,
  backIn,
  backOut,
  backInOut,
  bounceIn,
  bounceOut,
  bounceInOut,
}
