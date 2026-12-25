/**
 * Scale manipulation operations.
 */

import { SCALES } from './definitions'
import type { ScaleName } from './types'

/**
 * Get the MIDI pitches of a scale starting from a given root.
 *
 * @param rootMidi - Root MIDI pitch (e.g., 60 for C4)
 * @param scale - Scale intervals array or scale name
 * @param octaves - Number of octaves to generate (default: 1)
 * @returns Array of MIDI pitches
 *
 * @example
 * getScaleNotes(60, 'minor')     // → [60, 62, 63, 65, 67, 68, 70]
 * getScaleNotes(60, 'major', 2)  // → [60, 62, 64, 65, 67, 69, 71, 72, 74, 76, 77, 79, 81, 83]
 */
export function getScaleNotes(
  rootMidi: number,
  scale: readonly number[] | ScaleName,
  octaves: number = 1
): number[] {
  const intervals =
    typeof scale === 'string' ? (SCALES[scale] ?? SCALES.major) : scale
  const notes: number[] = []

  for (let oct = 0; oct < octaves; oct++) {
    for (const interval of intervals) {
      notes.push(rootMidi + interval + oct * 12)
    }
  }

  return notes
}

/**
 * Get the scale degree for a MIDI pitch within a scale.
 *
 * @param pitch - The MIDI pitch to check
 * @param rootMidi - The root MIDI pitch of the scale
 * @param scale - The scale intervals or name
 * @returns The scale degree (1-7+) or 0 if not in scale
 *
 * @example
 * getScaleDegree(62, 60, 'major')  // → 2 (D is 2nd degree of C major)
 * getScaleDegree(61, 60, 'major')  // → 0 (C# not in C major)
 */
export function getScaleDegree(
  pitch: number,
  rootMidi: number,
  scale: readonly number[] | ScaleName
): number {
  const intervals =
    typeof scale === 'string' ? (SCALES[scale] ?? SCALES.major) : scale

  // Get the interval from root (mod 12 for octave equivalence)
  const interval = (((pitch - rootMidi) % 12) + 12) % 12

  const index = intervals.indexOf(interval)
  return index === -1 ? 0 : index + 1
}

/**
 * Check if a MIDI pitch is in a scale.
 *
 * @param pitch - The MIDI pitch to check
 * @param rootMidi - The root MIDI pitch of the scale
 * @param scale - The scale intervals or name
 * @returns True if the pitch is in the scale
 *
 * @example
 * isInScale(62, 60, 'major')  // → true (D in C major)
 * isInScale(61, 60, 'major')  // → false (C# not in C major)
 */
export function isInScale(
  pitch: number,
  rootMidi: number,
  scale: readonly number[] | ScaleName
): boolean {
  return getScaleDegree(pitch, rootMidi, scale) !== 0
}

/**
 * Quantize a pitch to the nearest scale tone.
 *
 * @param pitch - The MIDI pitch to quantize
 * @param rootMidi - The root MIDI pitch of the scale
 * @param scale - The scale intervals or name
 * @param preferUp - Prefer higher pitch when equidistant (default: true)
 * @returns The quantized MIDI pitch
 *
 * @example
 * quantizeToScale(61, 60, 'major')  // → 62 (C# snaps to D)
 * quantizeToScale(61, 60, 'major', false)  // → 60 (C# snaps to C)
 */
export function quantizeToScale(
  pitch: number,
  rootMidi: number,
  scale: readonly number[] | ScaleName,
  preferUp: boolean = true
): number {
  const intervals =
    typeof scale === 'string' ? (SCALES[scale] ?? SCALES.major) : scale

  // Get the interval from root (mod 12)
  const interval = (((pitch - rootMidi) % 12) + 12) % 12

  // If already in scale, return as-is
  if (intervals.includes(interval)) {
    return pitch
  }

  // Find nearest scale degree
  let nearestBelow = -1
  let nearestAbove = 12

  for (const scaleInterval of intervals) {
    if (scaleInterval < interval && scaleInterval > nearestBelow) {
      nearestBelow = scaleInterval
    }
    if (scaleInterval > interval && scaleInterval < nearestAbove) {
      nearestAbove = scaleInterval
    }
  }

  // Wrap around for notes near boundaries
  if (nearestBelow === -1) {
    nearestBelow = (intervals[intervals.length - 1] ?? 0) - 12
  }
  if (nearestAbove === 12) {
    nearestAbove = (intervals[0] ?? 0) + 12
  }

  const distBelow = interval - nearestBelow
  const distAbove = nearestAbove - interval

  let targetInterval: number
  if (distBelow < distAbove) {
    targetInterval = nearestBelow
  } else if (distAbove < distBelow) {
    targetInterval = nearestAbove
  } else {
    // Equidistant
    targetInterval = preferUp ? nearestAbove : nearestBelow
  }

  // Normalize the interval
  const normalizedInterval = ((targetInterval % 12) + 12) % 12

  // Calculate the target MIDI pitch
  const octaveOffset = Math.floor((pitch - rootMidi) / 12) * 12
  let targetMidi = rootMidi + octaveOffset + normalizedInterval

  // Adjust if we wrapped around
  if (targetInterval >= 12) {
    targetMidi += 12
  } else if (targetInterval < 0) {
    targetMidi -= 12
  }

  return targetMidi
}

/**
 * Get a scale by name.
 *
 * @param name - The scale name
 * @returns The scale intervals or major scale if not found
 *
 * @example
 * getScale('minor')  // → [0, 2, 3, 5, 7, 8, 10]
 * getScale('unknown')  // → [0, 2, 4, 5, 7, 9, 11] (major)
 */
export function getScale(name: string): readonly number[] {
  return (
    (SCALES as Record<string, readonly number[] | undefined>)[name] ??
    SCALES.major
  )
}

/**
 * Get the relative major/minor scale.
 *
 * @param rootMidi - Root MIDI pitch
 * @param scale - Current scale name
 * @returns Object with relative scale root and name
 *
 * @example
 * getRelativeScale(60, 'minor')  // → { root: 63, scale: 'major' } (C minor → Eb major)
 * getRelativeScale(60, 'major')  // → { root: 57, scale: 'minor' } (C major → A minor)
 */
export function getRelativeScale(
  rootMidi: number,
  scale: 'major' | 'minor' | 'ionian' | 'aeolian'
): { root: number; scale: 'major' | 'minor' } {
  if (scale === 'major' || scale === 'ionian') {
    // Relative minor is 3 semitones down (or 9 up)
    return { root: rootMidi - 3, scale: 'minor' }
  } else {
    // Relative major is 3 semitones up
    return { root: rootMidi + 3, scale: 'major' }
  }
}

/**
 * Get the parallel major/minor scale (same root, different mode).
 *
 * @param rootMidi - Root MIDI pitch
 * @param scale - Current scale name
 * @returns Object with same root and parallel scale
 *
 * @example
 * getParallelScale(60, 'minor')  // → { root: 60, scale: 'major' } (C minor → C major)
 */
export function getParallelScale(
  rootMidi: number,
  scale: 'major' | 'minor'
): { root: number; scale: 'major' | 'minor' } {
  return {
    root: rootMidi,
    scale: scale === 'major' ? 'minor' : 'major',
  }
}
