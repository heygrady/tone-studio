import { keyToPitchClass, SCALES } from '@heygrady/tone-harmony'
import { clampMidiNote, midiToNoteName } from '@heygrady/tone-midi'

/** The scales that a key can have. */
export const MODES = [
  'major',
  'minor',
  'dorian',
  'phrygian',
  'lydian',
  'mixolydian',
] as const

export type Mode = (typeof MODES)[number]

export interface Key {
  /** The name of the first note, such as `A` or `Bb` */
  tonic: string
  mode: Mode
  /** The same note as a number from 0 (C) to 11 (B) */
  root: number
  /** Half steps from the first note to each note of the scale */
  scale: readonly number[]
}

const TONICS =
  /^(C|C#|Db|D|D#|Eb|E|F|F#|Gb|G|G#|Ab|A|A#|Bb|B) (major|minor|dorian|phrygian|lydian|mixolydian)$/

export function isMode(name: string): name is Mode {
  return (MODES as readonly string[]).includes(name)
}

/** Read a key such as `A minor`. */
export function readKey(text: string): Key | undefined {
  const [, tonic, mode] = TONICS.exec(text) ?? []
  if (tonic === undefined || mode === undefined || !isMode(mode)) return
  return { tonic, mode, root: keyToPitchClass(tonic), scale: SCALES[mode] }
}

/** The key of a sheet. `readItems` has checked it, but a sheet can also be made by hand. */
export function keyOf({ key: text }: { key: string }): Key {
  const key = readKey(text)
  if (!key) throw new Error(`"${text}" is not a key such as "A minor"`)
  return key
}

/** A key to spell out examples in, where only the mode is known. */
export function exampleKey(mode: Mode): Key {
  const tonic = SCALES[mode].includes(3) ? 'A' : 'C'
  return { tonic, mode, root: keyToPitchClass(tonic), scale: SCALES[mode] }
}

const LETTERS = ['C', 'D', 'E', 'F', 'G', 'A', 'B']

/**
 * The name of a note, spelled as the step of the key that it is: the sixth step of
 * D minor is `Bb`, not `A#`.
 */
export function nameStep(key: Key, step: number, pitchClass: number): string {
  const first = LETTERS.indexOf(key.tonic.charAt(0))
  const letter = LETTERS[(first + step) % 7] ?? 'C'
  const shift = ((pitchClass - keyToPitchClass(letter) + 18) % 12) - 6
  return letter + (shift < 0 ? 'b'.repeat(-shift) : '#'.repeat(shift))
}

/**
 * The name of a MIDI note, such as `Bb4`. Notes of the key are spelled as the key
 * does it, and so is the raised seventh step: `C#` in D minor.
 */
export function nameNote(note: number, key: Key): string {
  const interval = (note - key.root + 120) % 12
  const inScale = key.scale.indexOf(interval)
  const step = inScale === -1 && interval === 11 ? 6 : inScale
  if (step === -1) return midiToNoteName(clampMidiNote(note), true)
  const name = nameStep(key, step, note % 12)
  // The octave belongs to the letter: Cb4 is a half step under C4.
  const shift = name.includes('b') ? -1 : name.includes('#') ? 1 : 0
  return `${name}${Math.floor((note - shift) / 12) - 1}`
}
