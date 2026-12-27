/**
 * Key-locked musical stingers for game events (victory, levelUp, pickup,
 * danger, death). Pure math and note tables — zero Tone.js dependency.
 *
 * @packageDocumentation
 */

export const STINGER_KINDS = [
  'victory',
  'levelUp',
  'pickup',
  'danger',
  'death',
] as const

export type StingerKind = (typeof STINGER_KINDS)[number]

/** A single scheduled note in a key-locked stinger phrase. */
export interface StingerNote {
  /** MIDI note number (0..127). */
  readonly midi: number
  /** Offset from trigger time, in seconds. */
  readonly delay: number
  /** Note duration, in seconds. */
  readonly duration: number
  /** Velocity in [0, 1]. */
  readonly velocity: number
}

/** Parsed musical key: tonic pitch class (0 = C .. 11 = B) and scale intervals. */
export interface ParsedScale {
  readonly root: number
  readonly intervals: readonly number[]
}

const PITCH_CLASSES: Readonly<Record<string, number>> = {
  c: 0,
  'c#': 1,
  db: 1,
  d: 2,
  'd#': 3,
  eb: 3,
  e: 4,
  fb: 4,
  'e#': 5,
  f: 5,
  'f#': 6,
  gb: 6,
  g: 7,
  'g#': 8,
  ab: 8,
  a: 9,
  'a#': 10,
  bb: 10,
  b: 11,
  cb: 11,
}

const MODE_INTERVALS: Readonly<Record<string, readonly number[]>> = {
  major: [0, 2, 4, 5, 7, 9, 11],
  ionian: [0, 2, 4, 5, 7, 9, 11],
  minor: [0, 2, 3, 5, 7, 8, 10],
  aeolian: [0, 2, 3, 5, 7, 8, 10],
  dorian: [0, 2, 3, 5, 7, 9, 10],
  phrygian: [0, 1, 3, 5, 7, 8, 10],
  lydian: [0, 2, 4, 6, 7, 9, 11],
  mixolydian: [0, 2, 4, 5, 7, 9, 10],
  locrian: [0, 1, 3, 5, 6, 8, 10],
}

const DEFAULT_SCALE: ParsedScale = {
  root: 9, // A
  intervals: MODE_INTERVALS.minor ?? [0, 2, 3, 5, 7, 8, 10],
}

/**
 * Parse a key string such as `"A minor"`, `"C major"`, `"D dorian"`, or
 * `"F# lydian"` into a pitch-class root (0..11) and 7-note scale intervals.
 * Falls back to A minor when the input is unrecognized.
 */
export function parseKeyScale(key: string): ParsedScale {
  const parts = key.trim().toLowerCase().split(/\s+/)
  const rawRoot = parts[0]
  if (rawRoot === undefined) return DEFAULT_SCALE
  const root = PITCH_CLASSES[rawRoot]
  if (root === undefined) return DEFAULT_SCALE
  const rawMode = parts[1] ?? 'minor'
  const intervals = MODE_INTERVALS[rawMode] ?? DEFAULT_SCALE.intervals
  return { root, intervals }
}

/** Resolve a 0-based scale degree (positive or negative) to a MIDI note. */
function degreeToMidi(
  scale: ParsedScale,
  baseOctaveMidi: number,
  degree: number
): number {
  const len = scale.intervals.length
  const octave = Math.floor(degree / len)
  const index = ((degree % len) + len) % len
  const semitone = scale.intervals[index] ?? 0
  return Math.max(
    0,
    Math.min(127, baseOctaveMidi + scale.root + octave * 12 + semitone)
  )
}

/**
 * Build a key-locked musical stinger phrase in the given key (e.g. `"A minor"`).
 */
export function stingerNotes(
  kind: StingerKind,
  key: string
): readonly StingerNote[] {
  const scale = parseKeyScale(key)
  // Anchor C4 = 60 for bright stingers, C3 = 48 for low/dramatic stingers.
  const mid = 60
  const low = 48

  switch (kind) {
    case 'victory':
      return [
        {
          midi: degreeToMidi(scale, mid, 0),
          delay: 0,
          duration: 0.14,
          velocity: 0.78,
        },
        {
          midi: degreeToMidi(scale, mid, 2),
          delay: 0.08,
          duration: 0.14,
          velocity: 0.82,
        },
        {
          midi: degreeToMidi(scale, mid, 4),
          delay: 0.16,
          duration: 0.16,
          velocity: 0.86,
        },
        {
          midi: degreeToMidi(scale, mid, 7),
          delay: 0.24,
          duration: 0.55,
          velocity: 0.92,
        },
        {
          midi: degreeToMidi(scale, mid, 9),
          delay: 0.26,
          duration: 0.52,
          velocity: 0.76,
        },
      ]
    case 'levelUp':
      return [
        {
          midi: degreeToMidi(scale, mid, 0),
          delay: 0,
          duration: 0.11,
          velocity: 0.74,
        },
        {
          midi: degreeToMidi(scale, mid, 2),
          delay: 0.07,
          duration: 0.11,
          velocity: 0.78,
        },
        {
          midi: degreeToMidi(scale, mid, 4),
          delay: 0.14,
          duration: 0.12,
          velocity: 0.84,
        },
        {
          midi: degreeToMidi(scale, mid, 7),
          delay: 0.21,
          duration: 0.36,
          velocity: 0.88,
        },
      ]
    case 'pickup':
      return [
        {
          midi: degreeToMidi(scale, mid, 4),
          delay: 0,
          duration: 0.08,
          velocity: 0.7,
        },
        {
          midi: degreeToMidi(scale, mid, 7),
          delay: 0.06,
          duration: 0.18,
          velocity: 0.8,
        },
      ]
    case 'danger':
      return [
        {
          midi: degreeToMidi(scale, low, 0),
          delay: 0,
          duration: 0.14,
          velocity: 0.82,
        },
        {
          midi: degreeToMidi(scale, low, 1),
          delay: 0.14,
          duration: 0.22,
          velocity: 0.88,
        },
      ]
    case 'death':
      return [
        {
          midi: degreeToMidi(scale, mid, 4),
          delay: 0,
          duration: 0.16,
          velocity: 0.76,
        },
        {
          midi: degreeToMidi(scale, mid, 2),
          delay: 0.14,
          duration: 0.16,
          velocity: 0.72,
        },
        {
          midi: degreeToMidi(scale, mid, 1),
          delay: 0.28,
          duration: 0.18,
          velocity: 0.68,
        },
        {
          midi: degreeToMidi(scale, mid, 0),
          delay: 0.44,
          duration: 0.55,
          velocity: 0.74,
        },
        {
          midi: degreeToMidi(scale, low, 0),
          delay: 0.44,
          duration: 0.6,
          velocity: 0.78,
        },
      ]
  }
}

/** Default per-kind stinger cooldowns, in milliseconds. */
export const STINGER_COOLDOWN_MS: Readonly<Record<StingerKind, number>> = {
  victory: 1200,
  levelUp: 600,
  pickup: 180,
  danger: 800,
  death: 1500,
}

export interface StingerCooldown {
  /**
   * Returns `true` and records the trigger when the stinger is off cooldown;
   * returns `false` when still cooling down.
   */
  canPlay: (kind: StingerKind) => boolean
  /** Clears all recorded timestamps. */
  reset: () => void
}

/**
 * Cooldown gate preventing rapid game events from spamming overlapping
 * stingers into the mix.
 */
export function createStingerCooldown(
  overrides?: Partial<Record<StingerKind, number>>,
  now: () => number = () => Date.now()
): StingerCooldown {
  const lastPlayed = new Map<StingerKind, number>()

  return {
    canPlay(kind) {
      const limit = overrides?.[kind] ?? STINGER_COOLDOWN_MS[kind]
      const current = now()
      const prev = lastPlayed.get(kind)
      if (prev !== undefined && current - prev < limit) return false
      lastPlayed.set(kind, current)
      return true
    },
    reset() {
      lastPlayed.clear()
    },
  }
}
