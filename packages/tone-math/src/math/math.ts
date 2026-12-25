/**
 * Clamp a value to a range.
 */
export function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value))
}

/**
 * Linear interpolation between two values.
 * @param a - Start value
 * @param b - End value
 * @param t - Interpolation factor (0-1)
 */
export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t
}

/**
 * Inverse linear interpolation.
 * Returns the t value that would produce the given value.
 */
export function inverseLerp(a: number, b: number, value: number): number {
  if (a === b) return 0
  return (value - a) / (b - a)
}

/**
 * Remap a value from one range to another.
 */
export function remap(
  value: number,
  inMin: number,
  inMax: number,
  outMin: number,
  outMax: number
): number {
  const t = inverseLerp(inMin, inMax, value)
  return lerp(outMin, outMax, t)
}

/**
 * Calculate Euclidean distance between two points in N-dimensional space.
 */
export function euclideanDistance(a: number[], b: number[]): number {
  if (a.length !== b.length) {
    throw new Error('Vectors must have same length')
  }
  let sum = 0
  for (let i = 0; i < a.length; i++) {
    const diff = (a[i] ?? 0) - (b[i] ?? 0)
    sum += diff * diff
  }
  return Math.sqrt(sum)
}

/**
 * Calculate Euclidean distance for 3D feature vectors.
 * Optimized for common 3-dimensional feature matching.
 */
export function featureDistance3D(
  a: { x: number; y: number; z: number },
  b: { x: number; y: number; z: number }
): number {
  const dx = a.x - b.x
  const dy = a.y - b.y
  const dz = a.z - b.z
  return Math.sqrt(dx * dx + dy * dy + dz * dz)
}

/**
 * Normalize a value to 0-1 range.
 */
export function normalize(value: number, min: number, max: number): number {
  return clamp(inverseLerp(min, max, value), 0, 1)
}

/**
 * Smooth step interpolation (ease-in-out).
 */
export function smoothstep(t: number): number {
  return t * t * (3 - 2 * t)
}

/**
 * Smoother step interpolation (Ken Perlin's version).
 */
export function smootherstep(t: number): number {
  return t * t * t * (t * (t * 6 - 15) + 10)
}
