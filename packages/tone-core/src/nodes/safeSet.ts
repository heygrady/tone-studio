/**
 * Safe Property Setting
 *
 * Safely sets Tone.js object properties with dirty-checking to avoid
 * unnecessary Web Audio operations.
 */

/**
 * Safely sets a property only if the value has changed beyond tolerance.
 *
 * This utility implements a "dirty check" pattern to avoid unnecessary
 * Web Audio operations:
 * 1. Read the current value
 * 2. Compare to new value within tolerance
 * 3. Only write if the change exceeds tolerance
 *
 * Mode selection:
 * - **Tone.js objects** (have `.get()`/`.set()` methods): Always uses `.set()`,
 *   even for top-level Signal properties like `harmonicity` or `modulationIndex`
 * - **Direct property**: For plain objects without `.get()`/`.set()` methods
 * - **Dot-path on plain objects**: Uses nested property access
 *
 * @param target - The object containing the property
 * @param path - Property name ('harmonicity') or dot-path ('envelope.decay')
 * @param value - The new value to set
 * @param tolerance - Minimum change required to trigger update (default: 0.001)
 *
 * @example
 * ```typescript
 * import { safeSet } from './safeSet.js'
 *
 * // Direct property (Freeverb.dampening on plain object)
 * safeSet(reverb, 'dampening', freq, 1.0)
 *
 * // Tone.js synth - top-level Signal properties
 * safeSet(fmSynth, 'harmonicity', 3)
 * safeSet(fmSynth, 'modulationIndex', 12)
 *
 * // Tone.js synth - nested envelope properties
 * safeSet(monoSynth, 'envelope.decay', 0.3)
 * ```
 *
 * @remarks
 * **When to use safeSet:**
 * - For non-automatable parameters (discrete settings)
 * - When you need dirty-checking to avoid redundant updates
 * - For nested object properties like envelope settings
 *
 * **When to use safeRamp:**
 * - For automatable audio parameters (volume, frequency, etc.)
 * - When you want smooth transitions between values
 */
export function safeSet(
  target: object,
  path: string,
  value: number,
  tolerance = 0.001
): void {
  const t = target as { get?: () => object; set?: (v: object) => void }

  // If target has Tone.js get/set methods, always use them
  // (even for non-dotted paths like 'harmonicity' which are Signals)
  if (typeof t.get === 'function' && typeof t.set === 'function') {
    safeSetTone(target, path, value, tolerance)
  } else if (path.includes('.')) {
    // Dot-path on non-Tone object: use nested property access
    safeSetTone(target, path, value, tolerance)
  } else {
    // Direct property mode: use direct assignment
    safeSetDirect(target, path, value, tolerance)
  }
}

/** Direct property assignment (original behavior) */
function safeSetDirect(
  target: object,
  key: string,
  value: number,
  tolerance: number
): void {
  const current = (target as Record<string, unknown>)[key]

  // Guard: skip if value hasn't changed significantly
  if (typeof current === 'number' && Math.abs(current - value) <= tolerance) {
    return
  }

  ;(target as Record<string, number>)[key] = value
}

/** Dot-path mode using Tone.js get/set */
function safeSetTone(
  target: object,
  path: string,
  value: number,
  tolerance: number
): void {
  const t = target as { get?: () => object; set?: (v: object) => void }

  // Require Tone.js get/set methods for dot-path
  if (typeof t.get !== 'function' || typeof t.set !== 'function') {
    // Fallback: try direct nested assignment
    const current = getDeep(target, path)
    if (typeof current === 'number' && Math.abs(current - value) <= tolerance) {
      return
    }
    setDeep(target, path, value)
    return
  }

  // Get current value from Tone.js state
  const state = t.get()
  const current = getDeep(state, path)

  // Guard: skip if value hasn't changed significantly
  if (typeof current === 'number' && Math.abs(current - value) <= tolerance) {
    return
  }

  // Build nested object and call Tone.js .set()
  const update = buildNested(path, value)
  t.set(update)
}

/** Get value from nested path: 'envelope.decay' -> obj.envelope.decay */
function getDeep(obj: object, path: string): unknown {
  const parts = path.split('.')
  let current: unknown = obj
  for (const part of parts) {
    if (current == null || typeof current !== 'object') return undefined
    current = (current as Record<string, unknown>)[part]
  }
  return current
}

/** Set value at nested path for plain objects */
function setDeep(obj: object, path: string, value: number): void {
  const parts = path.split('.')
  let current: Record<string, unknown> = obj as Record<string, unknown>
  for (let i = 0; i < parts.length - 1; i++) {
    const part = parts[i]
    if (!part) {
      throw new Error('safeSet: invalid path segment')
    }
    if (current[part] == null || typeof current[part] !== 'object') {
      current[part] = {}
    }
    current = current[part] as Record<string, unknown>
  }
  const lastPart = parts[parts.length - 1]
  if (!lastPart) {
    throw new Error('safeSet: invalid path segment')
  }
  current[lastPart] = value
}

/** Build nested object from path: 'envelope.decay', 0.3 -> { envelope: { decay: 0.3 } } */
function buildNested(path: string, value: number): Record<string, unknown> {
  const parts = path.split('.')
  const result: Record<string, unknown> = {}
  let current = result
  for (let i = 0; i < parts.length - 1; i++) {
    const part = parts[i]
    if (!part) {
      throw new Error('safeSet: invalid path segment')
    }
    const next: Record<string, unknown> = {}
    current[part] = next
    current = next
  }
  const lastPart = parts[parts.length - 1]
  if (!lastPart) {
    throw new Error('safeSet: invalid path segment')
  }
  current[lastPart] = value
  return result
}
