/**
 * Pitch Gravity - Langevin-style melodic centering.
 *
 * Prevents melodic drift by biasing note selection toward a center pitch.
 * Uses Gaussian-like falloff for natural melodic contours.
 */

import type { Rng } from '@heygrady/tone-math'

/**
 * Compute gravity bias for a pitch relative to center.
 *
 * @param currentMidi - Current MIDI pitch
 * @param centerMidi - Center pitch (gravity anchor)
 * @param lambda - Decay constant (default: 0.01, higher = stronger pull)
 * @returns Bias value (0-1, 1 = at center)
 */
export function computeGravityBias(
  currentMidi: number,
  centerMidi: number,
  lambda: number = 0.01
): number {
  const distance = Math.abs(currentMidi - centerMidi)
  return Math.exp(-lambda * distance * distance)
}

/**
 * Sort candidates by proximity to center.
 *
 * @param candidates - Array of MIDI notes
 * @param center - Center pitch
 * @param lambda - Decay constant
 * @returns Sorted array (closest to center first)
 */
export function sortByGravity(
  candidates: number[],
  center: number,
  lambda: number = 0.01
): number[] {
  return [...candidates].sort((a, b) => {
    const biasA = computeGravityBias(a, center, lambda)
    const biasB = computeGravityBias(b, center, lambda)
    return biasB - biasA // Higher bias = closer to center
  })
}

/**
 * Apply pitch gravity as weights.
 *
 * @param candidates - Array of MIDI notes
 * @param center - Center pitch
 * @param lambda - Decay constant
 * @returns Array of weights corresponding to candidates
 */
export function applyPitchGravity(
  candidates: number[],
  center: number,
  lambda: number = 0.01
): number[] {
  return candidates.map((midi) => computeGravityBias(midi, center, lambda))
}

/**
 * Weighted random selection using gravity.
 *
 * @param candidates - Array of MIDI notes
 * @param center - Center pitch
 * @param lambda - Decay constant
 * @param rng - Seeded random number generator (REQUIRED)
 * @returns Selected MIDI note
 *
 * @example
 * import { Rng } from '@heygrady/tone-math'
 * const rng = new Rng('melody-seed')
 * const note = selectByGravity(candidates, center, 0.01, rng)
 */
export function selectByGravity(
  candidates: number[],
  center: number,
  lambda: number,
  rng: Rng
): number {
  if (candidates.length === 0) return center

  const weights = applyPitchGravity(candidates, center, lambda)
  const totalWeight = weights.reduce((sum, w) => sum + w, 0)

  if (totalWeight === 0) {
    return candidates[0] ?? center
  }

  let random = rng.next() * totalWeight
  for (let i = 0; i < candidates.length; i++) {
    const weight = weights[i]
    const candidate = candidates[i]
    if (weight === undefined || candidate === undefined) {
      continue
    }
    random -= weight
    if (random <= 0) return candidate
  }

  return candidates[candidates.length - 1] ?? center
}

/**
 * Compute center pitch from key.
 *
 * @param keyPc - Key pitch class (0-11)
 * @param octave - Target octave (default: 4)
 * @returns Center MIDI pitch
 */
export function computeCenterPitch(keyPc: number, octave: number = 4): number {
  return (octave + 1) * 12 + keyPc
}

/**
 * Adjust gravity strength for phrase position.
 *
 * Stronger gravity at phrase end (resolution), weaker in middle (exploration).
 *
 * @param baseLambda - Base lambda value
 * @param phrasePosition - Position in phrase (0-1)
 * @param maxMultiplier - Max strength multiplier (default: 3)
 * @returns Adjusted lambda
 */
export function adjustGravityForPhrase(
  baseLambda: number,
  phrasePosition: number,
  maxMultiplier: number = 3
): number {
  // Stronger at end (1.0), weaker in middle
  const multiplier = 1 + (maxMultiplier - 1) * phrasePosition
  return baseLambda * multiplier
}

/**
 * Compute directional gravity (bias up or down).
 *
 * @param center - Center pitch
 * @param direction - Preferred direction (1=up, -1=down)
 * @param strength - Directional strength (0-1)
 * @returns Adjusted center pitch
 */
export function computeDirectionalGravity(
  center: number,
  direction: 1 | -1,
  strength: number = 0.3
): number {
  // Shift center in preferred direction
  const shift = direction * strength * 12
  return center + shift
}

/**
 * Filter candidates by distance from center.
 *
 * @param candidates - Array of MIDI notes
 * @param center - Center pitch
 * @param maxDistance - Maximum distance in semitones
 * @returns Filtered candidates within range
 */
export function filterByGravityRange(
  candidates: number[],
  center: number,
  maxDistance: number = 24
): number[] {
  return candidates.filter((midi) => Math.abs(midi - center) <= maxDistance)
}

/**
 * Compute tessitura (comfortable range) around center.
 *
 * @param center - Center pitch
 * @param range - Range in semitones (default: 24 = 2 octaves)
 * @returns {floor, ceiling} bounds
 */
export function computeTessitura(
  center: number,
  range: number = 24
): { floor: number; ceiling: number } {
  const halfRange = range / 2
  return {
    floor: Math.max(0, center - halfRange),
    ceiling: Math.min(127, center + halfRange),
  }
}
