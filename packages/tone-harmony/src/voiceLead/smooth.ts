/**
 * Smooth voice leading algorithms.
 *
 * Provides distance minimization for chord transitions using LRU-cached inversions.
 */

import QuickLRU from 'quick-lru'

/**
 * LRU cache for pre-computed chord inversions.
 */
const inversionCache = new QuickLRU<string, number[][]>({ maxSize: 100 })

/**
 * Create a cache key from chord parameters.
 */
function getChordCacheKey(
  chord: number[],
  minOctave: number,
  maxOctave: number
): string {
  const sorted = [...chord].sort((a, b) => a - b)
  return `${sorted.join(',')}:${minOctave}-${maxOctave}`
}

/**
 * Calculate total voice leading distance between two chords.
 * Lower is better (smoother voice leading).
 *
 * @param chordA - First chord (MIDI pitches)
 * @param chordB - Second chord (MIDI pitches)
 * @returns Total movement in semitones
 *
 * @example
 * voiceLeadingDistanceMidi([60, 64, 67], [62, 65, 69])  // → 6
 */
export function voiceLeadingDistanceMidi(
  chordA: number[],
  chordB: number[]
): number {
  const minLength = Math.min(chordA.length, chordB.length)

  let totalDistance = 0
  for (let i = 0; i < minLength; i++) {
    const a = chordA[i]
    const b = chordB[i]
    if (a !== undefined && b !== undefined) {
      totalDistance += Math.abs(a - b)
    }
  }

  // Penalize voice count differences
  totalDistance += Math.abs(chordA.length - chordB.length) * 12

  return totalDistance
}

/**
 * Generate all inversions of a chord within octave range.
 * Uses LRU caching for performance.
 *
 * @param chord - Chord as MIDI pitches
 * @param minOctave - Minimum octave (default: 2)
 * @param maxOctave - Maximum octave (default: 5)
 * @returns Array of all valid inversions
 */
export function generateInversionsMidi(
  chord: number[],
  minOctave: number = 2,
  maxOctave: number = 5
): number[][] {
  const cacheKey = getChordCacheKey(chord, minOctave, maxOctave)
  const cached = inversionCache.get(cacheKey)
  if (cached) return cached

  const inversions: number[][] = []

  if (chord.length === 0) {
    inversionCache.set(cacheKey, inversions)
    return inversions
  }

  const firstNote = chord[0]
  if (firstNote === undefined) {
    inversionCache.set(cacheKey, inversions)
    return inversions
  }

  const minPitch = minOctave * 12
  const maxPitch = maxOctave * 12 + 11

  for (let rootOctave = minOctave; rootOctave <= maxOctave; rootOctave++) {
    const rootShift = (rootOctave - Math.floor(firstNote / 12) + 1) * 12

    // Root position
    const rootPosition = chord.map((m) => m + rootShift)
    if (rootPosition.every((m) => m >= minPitch && m <= maxPitch)) {
      inversions.push(rootPosition)
    }

    // First inversion
    if (chord.length >= 2) {
      const root = rootPosition[0]
      if (root !== undefined) {
        const firstInv = [root + 12, ...rootPosition.slice(1)]
        firstInv.sort((a, b) => a - b)
        if (firstInv.every((m) => m >= minPitch && m <= maxPitch)) {
          inversions.push(firstInv)
        }
      }
    }

    // Second inversion
    if (chord.length >= 3) {
      const root = rootPosition[0]
      const second = rootPosition[1]
      if (root !== undefined && second !== undefined) {
        const secondInv = [root + 12, second + 12, ...rootPosition.slice(2)]
        secondInv.sort((a, b) => a - b)
        if (secondInv.every((m) => m >= minPitch && m <= maxPitch)) {
          inversions.push(secondInv)
        }
      }
    }
  }

  inversionCache.set(cacheKey, inversions)
  return inversions
}

/**
 * Apply optimal voice leading to transition between chords.
 *
 * @param currentVoicing - Current chord voicing
 * @param targetChord - Target chord (root position)
 * @param minOctave - Minimum octave
 * @param maxOctave - Maximum octave
 * @returns Best inversion of target chord
 *
 * @example
 * applyVoiceLeadingMidi([60, 64, 67], [62, 65, 69])
 * // Returns inversion of Dm that minimizes movement from C
 */
export function applyVoiceLeadingMidi(
  currentVoicing: number[],
  targetChord: number[],
  minOctave: number = 2,
  maxOctave: number = 5
): number[] {
  const inversions = generateInversionsMidi(targetChord, minOctave, maxOctave)

  if (inversions.length === 0) return targetChord

  const firstInversion = inversions[0]
  if (!firstInversion) return targetChord

  let bestInversion = firstInversion
  let bestDistance = voiceLeadingDistanceMidi(currentVoicing, firstInversion)

  for (let i = 1; i < inversions.length; i++) {
    const inversion = inversions[i]
    if (!inversion) continue

    const distance = voiceLeadingDistanceMidi(currentVoicing, inversion)
    if (distance < bestDistance) {
      bestDistance = distance
      bestInversion = inversion
    }
  }

  return bestInversion
}

/**
 * Voice-lead an entire chord progression.
 *
 * @param chords - Array of chords (MIDI pitch arrays)
 * @param minOctave - Minimum octave
 * @param maxOctave - Maximum octave
 * @returns Voice-led progression
 */
export function voiceLeadProgressionMidi(
  chords: number[][],
  minOctave: number = 2,
  maxOctave: number = 5
): number[][] {
  if (chords.length === 0) return []

  const firstChord = chords[0]
  if (!firstChord) return []

  if (chords.length === 1) return [firstChord]

  const result: number[][] = [firstChord]

  for (let i = 1; i < chords.length; i++) {
    const previousVoicing = result[i - 1]
    const nextChord = chords[i]

    if (!previousVoicing || !nextChord) continue

    const voiceLedChord = applyVoiceLeadingMidi(
      previousVoicing,
      nextChord,
      minOctave,
      maxOctave
    )
    result.push(voiceLedChord)
  }

  return result
}

/**
 * Clear the inversion cache.
 */
export function clearInversionCacheMidi(): void {
  inversionCache.clear()
}

/**
 * Get current cache size.
 */
export function getInversionCacheSizeMidi(): number {
  return inversionCache.size
}
