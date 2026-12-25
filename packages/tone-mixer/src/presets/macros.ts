import { clamp, lerp } from '@heygrady/tone-math'

import type { InstrumentPreset, MacroMapping } from './types.js'
import type { ValidationResult } from './validation.js'

/**
 * Maps a normalized 0..1 value to a parameter range using the specified taper curve.
 *
 * Taper behavior:
 * - `'linear'` (default): `lerp(min, max, value)` — uniform scaling.
 * - `'exponential'`: `min * (max / min) ^ value` — natural for frequency-domain
 *   parameters (filter cutoff, oscillator frequency) where human perception is
 *   logarithmic. More knob resolution at the low end of the range.
 * - `'logarithmic'`: mirror of exponential — more knob resolution at the high end
 *   of the range. Natural for time-domain parameters (decay, release) where fine
 *   control over longer durations is more useful.
 *
 * Edge cases:
 * - Input `value` is clamped to [0, 1] before applying taper.
 * - If `min === max`, returns `min` regardless of taper.
 * - If `min <= 0` with exponential/logarithmic taper, falls back to linear
 *   (geometric interpolation requires a positive min for a valid ratio).
 */
export function resolveMacro(value: number, mapping: MacroMapping): number {
  const t = clamp(value, 0, 1)
  const { min, max, taper = 'linear' } = mapping

  if (min === max) return min

  switch (taper) {
    case 'exponential': {
      if (min <= 0) return lerp(min, max, t)
      return min * (max / min) ** t
    }
    case 'logarithmic': {
      if (min <= 0) return lerp(min, max, t)
      // Mirror of exponential: reflect the curve around the diagonal.
      // exponential(t) = min * r^t  →  logarithmic(t) = min + max - min * r^(1-t)
      const ratio = max / min
      return min + max - min * ratio ** (1 - t)
    }
    default:
      return lerp(min, max, t)
  }
}

/**
 * Resolve a dotted macro path against a preset's structure.
 * Returns the target value if the path resolves, or `null` if any segment
 * is missing, out of bounds, or attempts to traverse a primitive.
 *
 * Handles both object property access and array index access:
 * - `'options.filter.frequency'` → walks `root.options.filter.frequency`
 * - `'chain.0.options.frequency'` → walks `root.chain[0].options.frequency`
 */
export function resolveMacroPath(
  root: Record<string, unknown>,
  path: string
): unknown {
  const segments = path.split('.')
  let current: unknown = root

  for (const segment of segments) {
    if (current === null || current === undefined) return null
    if (typeof current !== 'object') return null

    const asIndex = Number(segment)
    if (Array.isArray(current) && !Number.isNaN(asIndex)) {
      current = current[asIndex]
    } else {
      current = (current as Record<string, unknown>)[segment]
    }
  }

  return current === undefined ? null : current
}

/**
 * Validate that all macro mappings in a preset resolve to actual parameters.
 * The path is resolved against the preset's own options/chain/mix structure.
 */
export function validateMacroPaths(preset: InstrumentPreset): ValidationResult {
  const errors: string[] = []

  if (!preset.macros) return { valid: true, errors: [] }

  const resolutionTarget: Record<string, unknown> = {
    options: preset.options,
    mix: preset.mix,
  }
  if (preset.chain) {
    resolutionTarget.chain = preset.chain
  }

  for (const mapping of preset.macros) {
    const resolved = resolveMacroPath(resolutionTarget, mapping.path)
    if (resolved === null) {
      errors.push(
        `Macro '${mapping.macro}' path '${mapping.path}' does not resolve in preset '${preset.id}'`
      )
    }
  }

  return { valid: errors.length === 0, errors }
}
