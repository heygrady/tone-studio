/**
 * Pedal Point Utilities
 *
 * Pedal points are sustained bass notes that persist across chord changes.
 * Common in synthwave sub-bass and drones.
 */

/**
 * Check if a pedal note is compatible with a chord.
 *
 * A pedal is compatible if it's the root, 5th, or doesn't clash.
 *
 * @param pedalNote - MIDI pitch of pedal
 * @param chord - Chord voicing (MIDI pitches)
 * @returns True if compatible
 */
export function isPedalCompatible(pedalNote: number, chord: number[]): boolean {
  if (chord.length === 0) return true

  const pedalPc = pedalNote % 12
  const chordPcs = chord.map((n) => n % 12)
  const rootPc = Math.min(...chord) % 12

  // Pedal is root - always compatible
  if (pedalPc === rootPc) return true

  // Pedal is 5th of root - usually compatible
  if (pedalPc === (rootPc + 7) % 12) return true

  // Check for half-step clash with any chord tone
  for (const chordPc of chordPcs) {
    const distance = Math.min(
      Math.abs(pedalPc - chordPc),
      12 - Math.abs(pedalPc - chordPc)
    )
    if (distance === 1) return false // Semitone clash
  }

  return true
}

/**
 * Find pedal candidates that work for two consecutive chords.
 *
 * @param chordA - First chord
 * @param chordB - Second chord
 * @returns Array of compatible pedal pitch classes
 */
export function findPedalCandidates(
  chordA: number[],
  chordB: number[]
): number[] {
  const candidates: number[] = []

  for (let pc = 0; pc < 12; pc++) {
    // Use octave 2 for testing
    const testPitch = 36 + pc
    if (
      isPedalCompatible(testPitch, chordA) &&
      isPedalCompatible(testPitch, chordB)
    ) {
      candidates.push(pc)
    }
  }

  return candidates
}

/**
 * Find the best pedal for an entire progression.
 *
 * @param chords - Array of chord voicings
 * @returns Best pedal pitch class or root of first chord
 */
export function findBestPedal(chords: number[][]): number {
  if (chords.length === 0) return 0

  // Start with first chord's root
  const firstRoot = Math.min(...(chords[0] ?? [60])) % 12

  // Count how many chords each pitch class is compatible with
  const compatibility: Record<number, number> = {}
  for (let pc = 0; pc < 12; pc++) {
    compatibility[pc] = 0
  }

  for (const chord of chords) {
    for (let pc = 0; pc < 12; pc++) {
      const testPitch = 36 + pc
      if (isPedalCompatible(testPitch, chord)) {
        compatibility[pc] = (compatibility[pc] ?? 0) + 1
      }
    }
  }

  // Find pitch class with highest compatibility
  let bestPc = firstRoot
  let bestCount = compatibility[firstRoot] ?? 0

  for (let pc = 0; pc < 12; pc++) {
    const count = compatibility[pc] ?? 0
    if (count > bestCount) {
      bestCount = count
      bestPc = pc
    }
  }

  return bestPc
}

/**
 * Determine if pedal should change for a new chord.
 *
 * @param currentPedal - Current pedal MIDI pitch
 * @param newChord - New chord voicing
 * @param preferRoot - Prefer root pedals (default: true)
 * @returns True if pedal should change
 */
export function shouldChangePedal(
  currentPedal: number,
  newChord: number[],
  preferRoot: boolean = true
): boolean {
  // If not compatible, must change
  if (!isPedalCompatible(currentPedal, newChord)) return true

  // If preferring root and current isn't root, change
  if (preferRoot) {
    const newRoot = Math.min(...newChord) % 12
    const currentPc = currentPedal % 12
    if (currentPc !== newRoot) return true
  }

  return false
}

/**
 * Get recommended pedal for a chord.
 *
 * @param chord - Chord voicing
 * @param octave - Target octave (default: 2)
 * @returns Recommended pedal MIDI pitch
 */
export function getRecommendedPedal(
  chord: number[],
  octave: number = 2
): number {
  if (chord.length === 0) return octave * 12 + 12 // C at target octave

  const root = Math.min(...chord) % 12
  return (octave + 1) * 12 + root
}

/**
 * Compute power pedal (root + 5th) for fuller sub-bass.
 *
 * @param root - Root MIDI pitch
 * @param octave - Target octave (default: 1)
 * @returns [root, fifth] in specified octave
 */
export function computePowerPedal(root: number, octave: number = 1): number[] {
  const rootPc = root % 12
  const fifthPc = (rootPc + 7) % 12

  const rootPitch = (octave + 1) * 12 + rootPc
  const fifthPitch = (octave + 1) * 12 + fifthPc

  return [rootPitch, fifthPitch]
}

/**
 * Calculate how many chords a pedal can sustain.
 *
 * @param pedal - Pedal MIDI pitch
 * @param upcomingChords - Array of upcoming chord voicings
 * @returns Number of chords pedal is compatible with
 */
export function calculatePedalHold(
  pedal: number,
  upcomingChords: number[][]
): number {
  let count = 0
  for (const chord of upcomingChords) {
    if (isPedalCompatible(pedal, chord)) {
      count++
    } else {
      break
    }
  }
  return count
}

/**
 * Check for parallel motion between pedal and bass.
 *
 * @param pedalA - First pedal pitch
 * @param pedalB - Second pedal pitch
 * @param bassA - First bass pitch
 * @param bassB - Second bass pitch
 * @returns True if parallel motion detected
 */
export function hasParallelMotion(
  pedalA: number,
  pedalB: number,
  bassA: number,
  bassB: number
): boolean {
  const pedalMotion = pedalB - pedalA
  const bassMotion = bassB - bassA

  // Check for parallel 5ths or octaves
  const interval = Math.abs(pedalA - bassA) % 12
  if (interval === 0 || interval === 7) {
    // Octave or 5th - check if motion is parallel
    if (pedalMotion !== 0 && pedalMotion === bassMotion) {
      return true
    }
  }

  return false
}
