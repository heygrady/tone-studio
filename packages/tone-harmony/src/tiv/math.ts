/**
 * Complex number arithmetic and TIV (Tonal Interval Vector) calculation.
 *
 * Uses Discrete Fourier Transform to project pitch classes into 6D complex space.
 */

import type { Complex, PitchClassSet, TonalIntervalVector } from './types'

// ============================================================================
// Complex Number Arithmetic
// ============================================================================

/**
 * Create a complex number.
 *
 * @param re - Real part
 * @param im - Imaginary part
 * @returns Complex number
 *
 * @example
 * complex(3, 4)  // → { re: 3, im: 4 }
 */
export function complex(re: number, im: number): Complex {
  return { re, im }
}

/**
 * Add two complex numbers.
 *
 * @param a - First complex number
 * @param b - Second complex number
 * @returns Sum
 *
 * @example
 * add(complex(1, 2), complex(3, 4))  // → { re: 4, im: 6 }
 */
export function add(a: Complex, b: Complex): Complex {
  return { re: a.re + b.re, im: a.im + b.im }
}

/**
 * Subtract two complex numbers.
 *
 * @param a - First complex number
 * @param b - Second complex number
 * @returns Difference (a - b)
 *
 * @example
 * sub(complex(5, 6), complex(2, 3))  // → { re: 3, im: 3 }
 */
export function sub(a: Complex, b: Complex): Complex {
  return { re: a.re - b.re, im: a.im - b.im }
}

/**
 * Multiply two complex numbers.
 *
 * @param a - First complex number
 * @param b - Second complex number
 * @returns Product
 *
 * @example
 * mul(complex(1, 2), complex(3, 4))  // → { re: -5, im: 10 }
 */
export function mul(a: Complex, b: Complex): Complex {
  return {
    re: a.re * b.re - a.im * b.im,
    im: a.re * b.im + a.im * b.re,
  }
}

/**
 * Magnitude (absolute value) of a complex number.
 *
 * @param c - Complex number
 * @returns Magnitude
 *
 * @example
 * magnitude(complex(3, 4))  // → 5
 */
export function magnitude(c: Complex): number {
  return Math.sqrt(c.re * c.re + c.im * c.im)
}

/**
 * Phase angle of a complex number (radians).
 *
 * @param c - Complex number
 * @returns Phase angle in radians
 *
 * @example
 * phase(complex(1, 1))  // → π/4 ≈ 0.785
 */
export function phase(c: Complex): number {
  return Math.atan2(c.im, c.re)
}

/**
 * Complex exponential: e^(i * theta) = cos(theta) + i*sin(theta).
 *
 * @param theta - Angle in radians
 * @returns Complex number on unit circle
 *
 * @example
 * cexp(Math.PI)  // → { re: -1, im: 0 } (approximately)
 */
export function cexp(theta: number): Complex {
  return { re: Math.cos(theta), im: Math.sin(theta) }
}

// ============================================================================
// TIV Calculation (Discrete Fourier Transform)
// ============================================================================

/** Pre-computed constant for DFT calculation */
const TWO_PI_OVER_12 = (2 * Math.PI) / 12

/**
 * Calculate the Tonal Interval Vector for a pitch class set.
 *
 * Uses DFT to project pitch classes into 6D complex space.
 * Each component represents different musical interval relationships.
 *
 * Formula: V(k) = Σ e^(-i * 2π * k * p / 12) for each pitch p
 *
 * @param pitchClasses - Array of pitch classes (0-11)
 * @returns TonalIntervalVector with 6 complex components
 *
 * @example
 * calculateTIV([0, 4, 7])  // C major triad
 * calculateTIV([0, 3, 7])  // C minor triad
 */
export function calculateTIV(pitchClasses: PitchClassSet): TonalIntervalVector {
  const zero: Complex = { re: 0, im: 0 }
  const result: TonalIntervalVector = {
    m1: { ...zero },
    m2: { ...zero },
    m3: { ...zero },
    m4: { ...zero },
    m5: { ...zero },
    m6: { ...zero },
  }

  // Sum contributions from each pitch class
  for (const p of pitchClasses) {
    // For each DFT component k = 1..6
    for (let k = 1; k <= 6; k++) {
      const angle = -TWO_PI_OVER_12 * k * p
      const contribution = cexp(angle)
      const key = `m${k}` as keyof TonalIntervalVector
      result[key] = add(result[key], contribution)
    }
  }

  return result
}

// ============================================================================
// TIV Distance (Voice-Leading / Harmonic Tension Metric)
// ============================================================================

/**
 * Calculate Euclidean distance between two TIVs.
 *
 * Measures voice-leading distance and harmonic tension between chords.
 * Chords with more common tones have smaller TIV distances.
 *
 * @param a - First TIV
 * @param b - Second TIV
 * @returns Euclidean distance in 6D complex space
 *
 * @example
 * const cMaj = calculateTIV([0, 4, 7])
 * const gMaj = calculateTIV([7, 11, 2])
 * tivDistance(cMaj, gMaj)  // Small (related chords)
 */
export function tivDistance(
  a: TonalIntervalVector,
  b: TonalIntervalVector
): number {
  let sumSquared = 0

  for (let k = 1; k <= 6; k++) {
    const key = `m${k}` as keyof TonalIntervalVector
    const diff = sub(a[key], b[key])
    sumSquared += diff.re * diff.re + diff.im * diff.im
  }

  return Math.sqrt(sumSquared)
}

/**
 * Calculate normalized TIV distance (0-1 range).
 *
 * @param a - First TIV
 * @param b - Second TIV
 * @returns Normalized distance (0 = identical, 1 = maximally distant)
 */
export function normalizedTivDistance(
  a: TonalIntervalVector,
  b: TonalIntervalVector
): number {
  const MAX_TIV_DISTANCE = 6.0 // Empirical maximum
  return Math.min(1, tivDistance(a, b) / MAX_TIV_DISTANCE)
}

/**
 * Get the total magnitude of a TIV (measure of harmonic "weight").
 *
 * @param tiv - TonalIntervalVector
 * @returns Sum of all component magnitudes
 */
export function tivMagnitude(tiv: TonalIntervalVector): number {
  let total = 0
  for (let k = 1; k <= 6; k++) {
    const key = `m${k}` as keyof TonalIntervalVector
    total += magnitude(tiv[key])
  }
  return total
}
