import type { Chord } from '../harmony/chord.js'
import type { Key } from '../harmony/key.js'
import { FIRST_ROOT, type PitchedPart, RANGES } from '../ranges.js'

export type TunePart = Exclude<PitchedPart, 'chords'>

/** Half steps from the root for the numbers between the notes of a chord. */
const BETWEEN: Partial<Record<number, readonly [number, number]>> = {
  2: [2, 1],
  4: [5, 6],
  6: [9, 8],
}

/** How far a step of the chord is above its root. */
export function chordStep(digit: number, chord: Chord, key: Key): number {
  if (digit > 7) return 12 + chordStep(digit - 7, chord, key)
  const { intervals } = chord
  const has = (...wanted: number[]): number | undefined =>
    wanted.find((interval) => intervals.includes(interval))
  switch (digit) {
    case 1:
      return 0
    // A suspended chord has another note there, a power chord has none.
    case 3:
      return has(4, 3, 5, 2) ?? chordStep(5, chord, key)
    case 5:
      return has(7, 6, 8) ?? 7
    // Without a seventh, the next note of the chord is the root above.
    case 7:
      return (intervals.length > 3 ? has(10, 11, 9) : undefined) ?? 12
    default: {
      const [first, second] = BETWEEN[digit] ?? [0, 0]
      const inScale = (interval: number): boolean =>
        key.scale.includes((chord.root + interval - key.root + 24) % 12)
      return inScale(first) || !inScale(second) ? first : second
    }
  }
}

/** How far a step of the key is above its first note. */
export function keyStep(digit: number, key: Key): number {
  if (digit > 7) return 12 + keyStep(digit - 7, key)
  return key.scale[digit - 1] ?? 0
}

/** Move a note by octaves until its part can play it. */
export function intoRange(pitch: number, part: PitchedPart): number {
  const { low, high } = RANGES[part]
  let moved = pitch
  while (moved > high) moved -= 12
  while (moved < low) moved += 12
  return moved
}

/** The first note from `from` up that has this pitch class. */
function firstFrom(from: number, pitchClass: number): number {
  return from + ((pitchClass - from + 120) % 12)
}

/**
 * Move a note that rubs against the chord a half step onto it: down, if it is right
 * above a note of the chord, and up, if the chord has raised it.
 */
export function settle(pitch: number, chord: Chord, key: Key): number {
  const isIn = (note: number): boolean =>
    chord.intervals.some((i) => (chord.root + i - note + 120) % 12 === 0)
  const isInKey = (note: number): boolean =>
    key.scale.includes((note - key.root + 120) % 12)
  if (isIn(pitch)) return pitch
  if (isIn(pitch + 1) && !isInKey(pitch + 1)) return pitch + 1
  if (isIn(pitch - 1)) return pitch - 1
  return pitch
}

export interface Tone {
  digit: number
  octave: number
}

/** The note that a number of a pattern stands for. */
export function findPitch(
  { digit, octave }: Tone,
  part: TunePart,
  steps: 'chord' | 'key',
  chord: Chord,
  key: Key
): number {
  const root = steps === 'key' ? key.root : chord.root
  const interval =
    steps === 'key' ? keyStep(digit, key) : chordStep(digit, chord, key)
  return intoRange(
    firstFrom(FIRST_ROOT[part], root) + interval + octave * 12,
    part
  )
}
