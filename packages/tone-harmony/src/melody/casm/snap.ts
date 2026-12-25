/**
 * CASM scale snapping.
 *
 * Snaps pitches to scale tones with direction preferences.
 */

import type { CasmScale, SnapDirection } from './types'

/**
 * Check if a pitch is in a scale.
 */
export function isInCasmScale(pitch: number, scale: CasmScale): boolean {
  const pitchClass = pitch % 12
  const relativePc = (((pitchClass - scale.root) % 12) + 12) % 12
  return scale.intervals.includes(relativePc)
}

/**
 * Snap a pitch to the nearest scale tone.
 *
 * @param pitch - MIDI pitch to snap
 * @param scale - Target scale
 * @param direction - Snap direction preference
 * @returns Snapped MIDI pitch
 */
export function snapToScale(
  pitch: number,
  scale: CasmScale,
  direction: SnapDirection = 'nearest'
): number {
  if (isInCasmScale(pitch, scale)) return pitch

  const pitchClass = pitch % 12
  const octave = Math.floor(pitch / 12)
  const relativePc = (((pitchClass - scale.root) % 12) + 12) % 12

  // Find nearest scale degree
  let nearestBelow = -1
  let nearestAbove = 12

  for (const interval of scale.intervals) {
    if (interval < relativePc) nearestBelow = Math.max(nearestBelow, interval)
    if (interval > relativePc) nearestAbove = Math.min(nearestAbove, interval)
  }

  // Handle wrapping
  if (nearestBelow === -1) {
    const lastInterval = scale.intervals[scale.intervals.length - 1]
    nearestBelow = lastInterval !== undefined ? lastInterval - 12 : -12
  }
  if (nearestAbove === 12) {
    const firstInterval = scale.intervals[0]
    nearestAbove = firstInterval !== undefined ? firstInterval + 12 : 12
  }

  let targetInterval: number
  const distBelow = relativePc - nearestBelow
  const distAbove = nearestAbove - relativePc

  switch (direction) {
    case 'up':
      targetInterval = nearestAbove
      break
    case 'down':
      targetInterval = nearestBelow
      break
    default:
      targetInterval = distBelow <= distAbove ? nearestBelow : nearestAbove
  }

  const normalizedInterval = ((targetInterval % 12) + 12) % 12
  let targetPitch = octave * 12 + scale.root + normalizedInterval

  if (targetInterval >= 12) targetPitch += 12
  if (targetInterval < 0) targetPitch -= 12

  return targetPitch
}

/**
 * Create a CASM scale from root and scale type.
 */
export function toCasmScale(root: number, scaleType: string): CasmScale {
  const scaleIntervals: Record<string, number[]> = {
    major: [0, 2, 4, 5, 7, 9, 11],
    minor: [0, 2, 3, 5, 7, 8, 10],
    dorian: [0, 2, 3, 5, 7, 9, 10],
    phrygian: [0, 1, 3, 5, 7, 8, 10],
    lydian: [0, 2, 4, 6, 7, 9, 11],
    mixolydian: [0, 2, 4, 5, 7, 9, 10],
    aeolian: [0, 2, 3, 5, 7, 8, 10],
    locrian: [0, 1, 3, 5, 6, 8, 10],
  }

  const intervals = scaleIntervals[scaleType]
  const defaultIntervals = scaleIntervals.major ?? [0, 2, 4, 5, 7, 9, 11]
  if (!intervals) {
    return { root, intervals: defaultIntervals }
  }
  return { root, intervals }
}
