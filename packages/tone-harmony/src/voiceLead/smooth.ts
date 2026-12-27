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
 * voiceLeadingDistanceMidi([60, 64, 67], [62, 65, 69])  // → 5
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
 * Generate all inversions of a chord that fit into some octaves.
 * Uses LRU caching for performance.
 *
 * @param chord - Chord as MIDI pitches, the root first
 * @param minOctave - Lowest octave (default: 2). Middle C is C4, as in `midiToOctave`
 * @param maxOctave - Highest octave, up to its B (default: 5)
 * @returns Array of all valid inversions, from low to high
 *
 * @example
 * generateInversionsMidi([60, 64, 67], 4, 4)  // → [[60, 64, 67]]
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
  const minPitch = (minOctave + 1) * 12
  const maxPitch = (maxOctave + 1) * 12 + 11

  // Down until nothing is left above the lowest pitch, then up one inversion at a time.
  let voicing = [...chord].sort((a, b) => a - b)
  while (voicing.some((note) => note >= minPitch)) {
    voicing = voicing.map((note) => note - 12)
  }
  while (voicing.length > 0 && voicing.every((note) => note <= maxPitch)) {
    if (voicing.every((note) => note >= minPitch)) inversions.push(voicing)
    const [lowest = 0, ...rest] = voicing
    let raised = lowest + 12
    while (rest.includes(raised)) raised += 12
    voicing = [...rest, raised].sort((a, b) => a - b)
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
