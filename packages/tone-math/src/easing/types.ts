/**
 * Easing function type.
 * Takes normalized input (0-1) and returns eased output (0-1).
 */
export type EasingFunction = (t: number) => number

/**
 * Bezier control points for custom easing.
 * Format: [x1, y1, x2, y2]
 */
export type BezierTuple = [number, number, number, number]

/**
 * Preset easing names.
 */
export type EasingPreset =
  | 'linear'
  | 'quadIn'
  | 'quadOut'
  | 'quadInOut'
  | 'cubicIn'
  | 'cubicOut'
  | 'cubicInOut'
  | 'polyIn'
  | 'polyOut'
  | 'polyInOut'
  | 'sineIn'
  | 'sineOut'
  | 'sineInOut'
  | 'expoIn'
  | 'expoOut'
  | 'expoInOut'
  | 'circleIn'
  | 'circleOut'
  | 'circleInOut'
  | 'elasticIn'
  | 'elasticOut'
  | 'elasticInOut'
  | 'backIn'
  | 'backOut'
  | 'backInOut'
  | 'bounceIn'
  | 'bounceOut'
  | 'bounceInOut'

/**
 * Easing configuration - either a preset name or a Bezier tuple.
 */
export type EasingType = EasingPreset | BezierTuple
