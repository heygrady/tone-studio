/**
 * Voicing builders for chord construction.
 */

import { INTERVALS } from '../pitch/intervals'
import { CHORD_FORMULAS } from './formulas'
import type { ChordQuality } from './types'

/**
 * Build a triad from a root note and quality.
 *
 * @param root - Root note as MIDI number
 * @param quality - Chord quality
 * @returns Triad voicing as MIDI notes
 *
 * @example
 * buildTriad(60, 'major')  // → [60, 64, 67] (C, E, G)
 * buildTriad(60, 'minor')  // → [60, 63, 67] (C, Eb, G)
 */
export function buildTriad(root: number, quality: ChordQuality): number[] {
  switch (quality) {
    case 'major':
      return [root, root + INTERVALS.major3rd, root + INTERVALS.perfect5th]
    case 'minor':
      return [root, root + INTERVALS.minor3rd, root + INTERVALS.perfect5th]
    case 'diminished':
      return [root, root + INTERVALS.minor3rd, root + INTERVALS.tritone]
    case 'augmented':
      return [root, root + INTERVALS.major3rd, root + INTERVALS.minor6th]
    case 'suspended':
      return [root, root + INTERVALS.perfect4th, root + INTERVALS.perfect5th]
    default:
      return [root, root + INTERVALS.major3rd, root + INTERVALS.perfect5th]
  }
}

/**
 * Build a 7th chord from a root note and quality.
 *
 * @param root - Root note as MIDI number
 * @param quality - Chord quality
 * @returns 7th chord voicing as MIDI notes
 *
 * @example
 * buildSeventh(60, 'major')  // → [60, 64, 67, 71] (Cmaj7)
 * buildSeventh(60, 'minor')  // → [60, 63, 67, 70] (Cm7)
 */
export function buildSeventh(root: number, quality: ChordQuality): number[] {
  const triad = buildTriad(root, quality)

  switch (quality) {
    case 'major':
      return [...triad, root + INTERVALS.major7th]
    case 'minor':
      return [...triad, root + INTERVALS.minor7th]
    case 'diminished':
      return [...triad, root + INTERVALS.major6th] // Dim7 = stacked m3
    case 'augmented':
      return [...triad, root + INTERVALS.major7th]
    case 'suspended':
      return [...triad, root + INTERVALS.minor7th] // 7sus4
    default:
      return [...triad, root + INTERVALS.major7th]
  }
}

/**
 * Build a chord from a formula name.
 *
 * @param root - Root note as MIDI number
 * @param formulaName - Name of the chord formula (e.g., 'maj7', 'm9')
 * @returns Chord voicing as MIDI notes
 *
 * @example
 * buildFromFormula(60, 'maj7')  // → [60, 64, 67, 71]
 * buildFromFormula(60, '9')     // → [60, 64, 67, 70, 74]
 */
export function buildFromFormula(root: number, formulaName: string): number[] {
  const formula =
    (CHORD_FORMULAS as Record<string, readonly number[] | undefined>)[
      formulaName
    ] ?? CHORD_FORMULAS.major
  return formula.map((interval) => root + interval)
}

/**
 * Build a sus2 voicing (root, 2nd, 5th).
 *
 * @param root - Root note as MIDI number
 * @returns Sus2 voicing as MIDI notes
 *
 * @example
 * buildSus2Voicing(60)  // → [60, 62, 67] (C, D, G)
 */
export function buildSus2Voicing(root: number): number[] {
  return [root, root + INTERVALS.major2nd, root + INTERVALS.perfect5th]
}

/**
 * Build a sus4 voicing (root, 4th, 5th).
 *
 * @param root - Root note as MIDI number
 * @returns Sus4 voicing as MIDI notes
 *
 * @example
 * buildSus4Voicing(60)  // → [60, 65, 67] (C, F, G)
 */
export function buildSus4Voicing(root: number): number[] {
  return [root, root + INTERVALS.perfect4th, root + INTERVALS.perfect5th]
}

/**
 * Build a power chord (root + 5th).
 *
 * @param root - Root note as MIDI number
 * @param addOctave - Include root octave (default: false)
 * @returns Power chord voicing as MIDI notes
 *
 * @example
 * buildPowerChord(60)        // → [60, 67]
 * buildPowerChord(60, true)  // → [60, 67, 72]
 */
export function buildPowerChord(
  root: number,
  addOctave: boolean = false
): number[] {
  const voicing = [root, root + INTERVALS.perfect5th]
  if (addOctave) {
    voicing.push(root + INTERVALS.octave)
  }
  return voicing
}

/**
 * Build a rootless voicing by removing the root note.
 * Useful when bass is playing the root.
 *
 * @param voicing - Current voicing as MIDI notes
 * @returns Voicing without the root (lowest note)
 *
 * @example
 * buildRootlessVoicing([60, 64, 67, 72])  // → [64, 67, 72]
 */
export function buildRootlessVoicing(voicing: number[]): number[] {
  if (voicing.length <= 1) return voicing

  const sorted = [...voicing].sort((a, b) => a - b)
  return sorted.slice(1) // Remove lowest note
}

/**
 * Transpose an entire voicing by a number of semitones.
 *
 * @param voicing - Voicing as MIDI notes
 * @param semitones - Semitones to transpose (positive = up)
 * @returns Transposed voicing
 *
 * @example
 * transposeVoicing([60, 64, 67], 5)  // → [65, 69, 72] (C → F)
 */
export function transposeVoicing(
  voicing: number[],
  semitones: number
): number[] {
  return voicing.map((note) => note + semitones)
}

/**
 * Set the octave of a voicing (keeps intervals, changes register).
 *
 * @param voicing - Voicing as MIDI notes
 * @param targetOctave - Target octave (0-8)
 * @returns Voicing in new register
 *
 * @example
 * setVoicingOctave([60, 64, 67], 5)  // → [72, 76, 79] (C5, E5, G5)
 */
export function setVoicingOctave(
  voicing: number[],
  targetOctave: number
): number[] {
  if (voicing.length === 0) return voicing

  const root = Math.min(...voicing)
  const currentOctave = Math.floor(root / 12) - 1
  const offset = (targetOctave - currentOctave) * 12

  return voicing.map((note) => note + offset)
}

/**
 * Build an add9 voicing by adding the 9th to an existing voicing.
 *
 * @param voicing - Current voicing as MIDI notes
 * @param octaveOffset - Octaves above its normal place, over the first octave (default: 0)
 * @returns New voicing with added 9th
 *
 * @example
 * buildAdd9Voicing([60, 64, 67])  // → [60, 64, 67, 74] (C, E, G + D5)
 */
export function buildAdd9Voicing(
  voicing: number[],
  octaveOffset: number = 0
): number[] {
  if (voicing.length === 0) return voicing

  const root = Math.min(...voicing)
  const ninth = root + INTERVALS.major9th + octaveOffset * 12

  return [...voicing, ninth]
}

/**
 * Add an extension to an existing voicing.
 *
 * @param voicing - Current voicing as MIDI notes
 * @param extension - Extension to add ('9' | '11' | '13')
 * @param octaveOffset - Octaves above its normal place, over the first octave (default: 0)
 * @returns Voicing with added extension
 *
 * @example
 * addExtension([60, 64, 67], '9')   // → [60, 64, 67, 74]
 * addExtension([60, 64, 67], '11')  // → [60, 64, 67, 77]
 */
export function addExtension(
  voicing: number[],
  extension: '9' | '11' | '13',
  octaveOffset: number = 0
): number[] {
  if (voicing.length === 0) return voicing

  const root = Math.min(...voicing)
  let interval: number

  switch (extension) {
    case '9':
      interval = INTERVALS.major9th
      break
    case '11':
      interval = INTERVALS.perfect11th
      break
    case '13':
      interval = INTERVALS.major13th
      break
    default:
      return voicing
  }

  const extensionNote = root + interval + octaveOffset * 12
  return [...voicing, extensionNote]
}

/**
 * Drop the second voice an octave for a "drop 2" voicing.
 *
 * Drop 2 voicings create wider spacing commonly used in jazz piano.
 *
 * @param voicing - Close-position voicing (sorted)
 * @returns Drop 2 voicing
 *
 * @example
 * dropTwo([60, 64, 67, 72])  // → [55, 60, 64, 72] (drop G down)
 */
export function dropTwo(voicing: number[]): number[] {
  if (voicing.length < 2) return voicing

  const sorted = [...voicing].sort((a, b) => a - b)
  const secondHighest = sorted[sorted.length - 2]
  const highest = sorted[sorted.length - 1]
  if (secondHighest === undefined || highest === undefined) return sorted

  const result = [...sorted.slice(0, -2), secondHighest - 12, highest]
  return result.sort((a, b) => a - b)
}

/**
 * Drop the third voice an octave for a "drop 3" voicing.
 *
 * @param voicing - Close-position voicing (sorted)
 * @returns Drop 3 voicing
 */
export function dropThree(voicing: number[]): number[] {
  if (voicing.length < 3) return voicing

  const sorted = [...voicing].sort((a, b) => a - b)
  const thirdHighest = sorted[sorted.length - 3]
  if (thirdHighest === undefined) return sorted

  const result = sorted.map((note, i) =>
    i === sorted.length - 3 ? note - 12 : note
  )
  return result.sort((a, b) => a - b)
}

/**
 * Invert a chord up (move bass note up an octave).
 *
 * @param voicing - Voicing as MIDI notes
 * @returns First inversion
 *
 * @example
 * invertUp([60, 64, 67])  // → [64, 67, 72] (E, G, C)
 */
export function invertUp(voicing: number[]): number[] {
  if (voicing.length < 2) return voicing

  const sorted = [...voicing].sort((a, b) => a - b)
  const bass = sorted[0]
  if (bass === undefined) return sorted
  return [...sorted.slice(1), bass + 12]
}

/**
 * Invert a chord down (move top note down an octave).
 *
 * @param voicing - Voicing as MIDI notes
 * @returns Inversion with top moved down
 */
export function invertDown(voicing: number[]): number[] {
  if (voicing.length < 2) return voicing

  const sorted = [...voicing].sort((a, b) => a - b)
  const top = sorted[sorted.length - 1]
  if (top === undefined) return sorted
  return [top - 12, ...sorted.slice(0, -1)].sort((a, b) => a - b)
}

/**
 * Stack a voicing in quartal intervals (perfect 4ths).
 *
 * Quartal harmony creates an open, modern sound characteristic
 * of atmospheric pads.
 *
 * @param root - Root note as MIDI number
 * @param voices - Number of voices to stack (default: 4)
 * @returns Quartal voicing
 *
 * @example
 * buildQuartalVoicing(60, 4)  // → [60, 65, 70, 75] (C, F, Bb, Eb)
 */
export function buildQuartalVoicing(
  root: number,
  voices: number = 4
): number[] {
  const voicing: number[] = []
  let current = root

  for (let i = 0; i < voices; i++) {
    voicing.push(current)
    current += INTERVALS.perfect4th
  }

  return voicing
}

/**
 * Build a cluster voicing (notes within a whole tone).
 *
 * Cluster voicings create dense, atmospheric textures.
 *
 * @param center - Center note as MIDI number
 * @param width - Width in semitones (default: 4)
 * @returns Cluster voicing
 *
 * @example
 * buildClusterVoicing(72, 4)  // → [70, 71, 72, 73, 74]
 */
export function buildClusterVoicing(
  center: number,
  width: number = 4
): number[] {
  const halfWidth = Math.floor(width / 2)
  const voicing: number[] = []

  for (let i = -halfWidth; i <= halfWidth; i++) {
    voicing.push(center + i)
  }

  return voicing
}

/**
 * Build a quartal voicing aligned to chord tones.
 *
 * Strategy selection based on tension:
 * - Low tension (< 0.3): Start from 5th (stable, open)
 * - Medium tension (0.3-0.7): Start from 3rd (warm)
 * - High tension (> 0.7): Start from 7th
 *
 * @param chordVoicing - Current chord as MIDI pitches
 * @param voices - Number of quartal voices (2-4)
 * @param tension - Tension level (0-1)
 * @returns Quartal voicing aligned to chord
 */
export function buildChordAlignedQuartal(
  chordVoicing: number[],
  voices: number = 3,
  tension: number = 0.3
): number[] {
  if (chordVoicing.length === 0) {
    return buildQuartalVoicing(60, voices)
  }

  const sorted = [...chordVoicing].sort((a, b) => a - b)
  const root = sorted[0]

  let anchor: number

  if (tension >= 0.7 && sorted.length >= 4) {
    anchor = sorted[3] ?? sorted[sorted.length - 1] ?? root ?? 60
  } else if (tension >= 0.3 && sorted.length >= 2) {
    anchor = sorted[1] ?? root ?? 60
  } else if (sorted.length >= 3) {
    anchor = sorted[2] ?? sorted[sorted.length - 1] ?? root ?? 60
  } else {
    anchor = root ?? 60
  }

  return buildQuartalVoicing(anchor, voices)
}

/**
 * Spread a voicing across a wider range.
 *
 * @param voicing - Close voicing
 * @param targetSpread - Target spread in semitones
 * @returns Spread voicing
 */
export function spreadVoicing(
  voicing: number[],
  targetSpread: number = 24
): number[] {
  if (voicing.length < 2) return voicing

  const sorted = [...voicing].sort((a, b) => a - b)
  const low = sorted[0]
  const high = sorted[sorted.length - 1]
  if (low === undefined || high === undefined) return sorted
  const currentSpread = high - low

  if (currentSpread >= targetSpread) return sorted

  // Spread by moving every other note up an octave
  return sorted.map((note, i) => (i % 2 === 1 ? note + 12 : note))
}

/**
 * Constrain a voicing to a pitch range.
 *
 * @param voicing - Voicing to constrain
 * @param minPitch - Minimum MIDI pitch
 * @param maxPitch - Maximum MIDI pitch
 * @returns Constrained voicing (notes shifted by octaves to fit)
 */
export function constrainToRange(
  voicing: number[],
  minPitch: number,
  maxPitch: number
): number[] {
  return voicing.map((note) => {
    while (note < minPitch) note += 12
    while (note > maxPitch) note -= 12
    return note
  })
}

/**
 * Every way to play a chord with a number of notes inside a range. Each note of
 * the chord is there at least once, and the root may be anywhere.
 *
 * @param pitchClasses - The notes of the chord (0-11)
 * @param minPitch - Minimum MIDI pitch
 * @param maxPitch - Maximum MIDI pitch
 * @param voices - Number of notes. With fewer than the chord has, there is no way
 * @returns Voicings, each from low to high
 *
 * @example
 * voicingsInRange([0, 4, 7], 60, 72, 3)
 * // → [[60, 64, 67], [64, 67, 72]]
 */
export function voicingsInRange(
  pitchClasses: readonly number[],
  minPitch: number,
  maxPitch: number,
  voices: number
): number[][] {
  const wanted = new Set(pitchClasses)
  const notes: number[] = []
  for (let note = minPitch; note <= maxPitch; note++) {
    if (wanted.has(note % 12)) notes.push(note)
  }

  const voicings: number[][] = []
  const add = (voicing: number[], from: number): void => {
    if (voicing.length === voices) {
      const found = new Set(voicing.map((note) => note % 12))
      if (found.size === wanted.size) voicings.push(voicing)
      return
    }
    for (const [index, note] of notes.entries()) {
      if (index >= from) add([...voicing, note], index + 1)
    }
  }
  add([], 0)
  return voicings
}
