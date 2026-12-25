/**
 * Probability grid scaling and density manipulation.
 *
 * Anchors (0.0 and 1.0) are preserved during scaling operations:
 * - 0.0 stays 0.0 (never triggers)
 * - 1.0 stays 1.0 (always triggers)
 * - Values between are scaled
 *
 * @packageDocumentation
 */

import { clamp, lerp } from '@heygrady/tone-math'

import type { ProbabilityGrid } from '../probability/types.js'
import type { SectionName } from './types.js'

/**
 * Check if a value is an anchor (0 or 1).
 */
function isAnchor(value: number): boolean {
  return value === 0 || value === 1
}

/**
 * Scale a probability grid by a density factor while preserving anchors.
 *
 * Anchors (0.0 and 1.0) are preserved:
 * - 0.0 stays 0.0 (never triggers)
 * - 1.0 stays 1.0 (always triggers)
 * - Values between are scaled
 *
 * @param grid - Probability grid to scale
 * @param density - Density multiplier (0-2 typical range)
 * @returns Scaled probability grid
 *
 * @example
 * ```ts
 * const grid = [0, 0.5, 1, 0.5]
 * const scaled = scaleProbabilityGrid(grid, 0.5)
 * // Returns: [0, 0.25, 1, 0.25]
 * ```
 */
export function scaleProbabilityGrid(
  grid: ProbabilityGrid,
  density: number
): ProbabilityGrid {
  return grid.map((value) => {
    if (isAnchor(value)) return value
    return clamp(value * density, 0, 1)
  })
}

/**
 * Scale with separate boost and reduction factors.
 *
 * Values above 0.5 use the boost factor, values below use the reduce factor.
 * Anchors (0 and 1) are preserved.
 *
 * @param grid - Probability grid to scale
 * @param boost - Factor for values > 0.5
 * @param reduce - Factor for values < 0.5
 * @returns Scaled probability grid
 *
 * @example
 * ```ts
 * const grid = [0.3, 0.7]
 * const scaled = scaleGridAsymmetric(grid, 1.5, 0.5)
 * // 0.3 * 0.5 = 0.15, 0.7 * 1.5 = 1.05 -> clamped to 1
 * ```
 */
export function scaleGridAsymmetric(
  grid: ProbabilityGrid,
  boost: number,
  reduce: number
): ProbabilityGrid {
  return grid.map((value) => {
    if (isAnchor(value)) return value
    const factor = value >= 0.5 ? boost : reduce
    return clamp(value * factor, 0, 1)
  })
}

/**
 * Add a fixed offset to all non-anchor probabilities.
 *
 * @param grid - Probability grid to offset
 * @param offset - Value to add (can be negative)
 * @returns Offset probability grid
 *
 * @example
 * ```ts
 * const grid = [0, 0.5, 1, 0.3]
 * const offset = offsetProbabilityGrid(grid, 0.2)
 * // Returns: [0, 0.7, 1, 0.5]
 * ```
 */
export function offsetProbabilityGrid(
  grid: ProbabilityGrid,
  offset: number
): ProbabilityGrid {
  return grid.map((value) => {
    if (isAnchor(value)) return value
    return clamp(value + offset, 0, 1)
  })
}

/**
 * Create a grid with uniformly reduced density.
 *
 * Reduces all non-anchor values proportionally to achieve target density.
 *
 * @param grid - Probability grid to sparsify
 * @param targetDensity - Target density (0-1)
 * @returns Sparsified probability grid
 *
 * @example
 * ```ts
 * const grid = [1, 1, 1, 1]
 * const sparse = sparsifyGrid(grid, 0.5)
 * // Reduces probabilities to achieve ~50% density
 * ```
 */
export function sparsifyGrid(
  grid: ProbabilityGrid,
  targetDensity: number
): ProbabilityGrid {
  const currentDensity = calculateGridDensity(grid)

  // If target >= current, return unchanged
  if (targetDensity >= currentDensity || currentDensity === 0) {
    return [...grid]
  }

  // Calculate scale factor to achieve target density
  const scaleFactor = targetDensity / currentDensity

  return grid.map((value) => {
    if (isAnchor(value)) return value
    return clamp(value * scaleFactor, 0, 1)
  })
}

/**
 * Calculate the density of a probability grid (0-1).
 *
 * Returns the average probability across all steps.
 *
 * @param grid - Probability grid to analyze
 * @returns Density value between 0 and 1
 *
 * @example
 * ```ts
 * calculateGridDensity([1, 0, 1, 0]) // 0.5
 * calculateGridDensity([1, 1, 1, 1]) // 1.0
 * ```
 */
export function calculateGridDensity(grid: ProbabilityGrid): number {
  if (grid.length === 0) return 0
  const sum = grid.reduce((acc, val) => acc + val, 0)
  return sum / grid.length
}

/**
 * Blend between two grids with anchor-aware interpolation.
 *
 * If either grid has an anchor at a position, the result preserves that anchor.
 *
 * @param gridA - First probability grid
 * @param gridB - Second probability grid
 * @param blend - Blend factor (0 = gridA, 1 = gridB)
 * @returns Blended probability grid
 *
 * @example
 * ```ts
 * const a = [1.0, 0.5]
 * const b = [0.5, 1.0]
 * const blended = blendGridsWithDensity(a, b, 0.5)
 * // Returns: [1.0, 1.0] - anchors preserved from either grid
 * ```
 */
export function blendGridsWithDensity(
  gridA: ProbabilityGrid,
  gridB: ProbabilityGrid,
  blend: number
): ProbabilityGrid {
  const clampedBlend = clamp(blend, 0, 1)
  const length = Math.max(gridA.length, gridB.length)
  const result: ProbabilityGrid = []

  for (let i = 0; i < length; i++) {
    const a = gridA[i] ?? 0
    const b = gridB[i] ?? 0

    // Preserve anchors from either grid
    if (a === 1 || b === 1) {
      result.push(1)
    } else if (a === 0 && b === 0) {
      result.push(0)
    } else {
      // Interpolate non-anchor values
      result.push(lerp(a, b, clampedBlend))
    }
  }

  return result
}

/**
 * Section density multipliers.
 *
 * These values represent how "busy" each section typically is:
 * - drop: 0 (silent, tension build)
 * - breakdown: 0.3 (sparse)
 * - intro: 0.5 (building)
 * - outro: 0.6 (fading)
 * - verse: 0.8 (moderate)
 * - build: 1.2 (increasing)
 * - chorus: 1.5 (peak energy)
 */
const SECTION_DENSITY: Record<SectionName, number> = {
  intro: 0.5,
  verse: 0.8,
  build: 1.2,
  chorus: 1.5,
  breakdown: 0.3,
  drop: 0,
  outro: 0.6,
}

/**
 * Get density multiplier for a section.
 *
 * @param section - Section name (case-insensitive)
 * @returns Density multiplier for the section
 *
 * @example
 * ```ts
 * getDensityForSection('chorus') // 1.5
 * getDensityForSection('INTRO')  // 0.5
 * getDensityForSection('unknown') // 1.0 (default)
 * ```
 */
export function getDensityForSection(section: string): number {
  const normalized = section.toLowerCase() as SectionName
  return SECTION_DENSITY[normalized] ?? 1.0
}
