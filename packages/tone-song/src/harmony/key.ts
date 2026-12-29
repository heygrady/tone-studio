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

const TONIC_NAMES_FLAT = [
  'C',
  'Db',
  'D',
  'Eb',
  'E',
  'F',
  'F#',
  'G',
  'Ab',
  'A',
  'Bb',
  'B',
] as const

const TONIC_NAMES_SHARP = [
  'C',
  'C#',
  'D',
  'D#',
  'E',
  'F',
  'F#',
  'G',
  'G#',
  'A',
  'Bb',
  'B',
] as const

/** Format a `Key` as a readable musical key string such as `C major` or `G dorian`. */
export function formatKey(key: Pick<Key, 'tonic' | 'mode'>): string {
  return `${key.tonic} ${key.mode}`
}

/**
 * Resolve the effective musical key for a section, applying optional semitone
 * transposition (`keyShift`) and mode override (`modeShift`). Returns the exact
 * base `Key` with zero extra allocation when neutral.
 */
export function effectiveSectionKey(
  sheet: { readonly key: string },
  section?: {
    readonly keyShift?: number | undefined
    readonly modeShift?: Mode | undefined
  }
): Key {
  const base = keyOf(sheet)
  const shift = section?.keyShift ?? 0
  const mode = section?.modeShift ?? base.mode
  if (shift === 0 && mode === base.mode) return base
  const root = (((base.root + shift) % 12) + 12) % 12
  const preferSharp =
    base.tonic.includes('#') &&
    (mode === 'major' || mode === 'lydian' || mode === 'mixolydian')
  const table = preferSharp ? TONIC_NAMES_SHARP : TONIC_NAMES_FLAT
  const tonic = shift === 0 ? base.tonic : (table[root] ?? 'C')
  return { tonic, mode, root, scale: SCALES[mode] }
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
