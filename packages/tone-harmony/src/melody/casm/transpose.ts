/**
 * CASM pattern transposition.
 *
 * Transposes melodic patterns to fit harmonic context.
 */

import type {
  CasmChordVoicing,
  CasmNoteEvent,
  CasmScale,
  PatternData,
  TransposeMode,
} from './types'

/**
 * Transpose a pattern to a chord using the specified mode.
 *
 * @param pattern - Pattern to transpose
 * @param chord - Target chord voicing
 * @param scale - Current scale
 * @param mode - Transpose mode
 * @returns Transposed pattern
 */
export function transposeToChord(
  pattern: PatternData,
  chord: CasmChordVoicing,
  scale: CasmScale,
  mode: TransposeMode
): PatternData {
  const transposedEvents: CasmNoteEvent[] = []

  for (const event of pattern.events) {
    let newPitch: number

    switch (mode) {
      case 'root-trans':
        // Transpose relative to chord root
        newPitch = transposeToRoot(event.pitch, chord.root, scale.root)
        break
      case 'root-fixed':
        // Keep relative to scale root
        newPitch = event.pitch
        break
      case 'guitar':
        // Cycle through chord tones
        newPitch = mapToChordTone(event.pitch, chord)
        break
      default:
        newPitch = event.pitch
    }

    transposedEvents.push({
      ...event,
      pitch: newPitch,
    })
  }

  return { events: transposedEvents }
}

/**
 * Transpose pitch to a new root.
 */
function transposeToRoot(
  pitch: number,
  newRoot: number,
  originalRoot: number
): number {
  const interval = newRoot - originalRoot
  return pitch + interval
}

/**
 * Map pitch to nearest chord tone.
 */
function mapToChordTone(pitch: number, chord: CasmChordVoicing): number {
  const pitchClass = pitch % 12
  const octave = Math.floor(pitch / 12)

  // Find chord tone pitch classes
  const chordPitchClasses = chord.intervals.map((i) => (chord.root + i) % 12)

  // Find nearest chord pitch class
  let nearestPc = chordPitchClasses[0] ?? chord.root
  let minDistance = 12

  for (const chordPc of chordPitchClasses) {
    const dist = Math.min(
      Math.abs(pitchClass - chordPc),
      12 - Math.abs(pitchClass - chordPc)
    )
    if (dist < minDistance) {
      minDistance = dist
      nearestPc = chordPc
    }
  }

  return octave * 12 + nearestPc
}

/**
 * Check if a pitch is a chord tone.
 */
export function isCasmChordTone(
  pitch: number,
  chord: CasmChordVoicing
): boolean {
  const pitchClass = pitch % 12
  const chordPitchClasses = chord.intervals.map((i) => (chord.root + i) % 12)
  return chordPitchClasses.includes(pitchClass)
}

/**
 * Snap a pitch to the nearest chord tone.
 */
export function snapToChordTones(
  pitch: number,
  chord: CasmChordVoicing
): number {
  return mapToChordTone(pitch, chord)
}

/**
 * Convert MIDI notes to a chord voicing.
 */
export function notesToCasmChord(notes: number[]): CasmChordVoicing {
  if (notes.length === 0) {
    return { root: 0, intervals: [0, 4, 7] }
  }

  const sorted = [...notes].sort((a, b) => a - b)
  const rootNote = sorted[0]
  if (rootNote === undefined) {
    return { root: 0, intervals: [0, 4, 7] }
  }
  const root = rootNote % 12
  const intervals = sorted.map((n) => ((n % 12) - root + 12) % 12)

  return { root, intervals }
}
