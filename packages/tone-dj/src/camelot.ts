import type { Rng } from '@heygrady/tone-math'

/** Harmonic relationship between two consecutive DJ tracks on the Camelot wheel. */
export type HarmonicRelation =
  | 'Same Key'
  | 'Relative Minor'
  | 'Relative Major'
  | '+5th Lift'
  | '-5th Warm'
  | 'Modal Shift'

export interface CamelotPosition {
  /** Wheel hour from 1 to 12. */
  readonly hour: number
  /** `A` = minor/dorian/phrygian, `B` = major/lydian/mixolydian. */
  readonly letter: 'A' | 'B'
}

export interface HarmonicPick {
  readonly key: string
  readonly relation: HarmonicRelation
  readonly camelot: string
}

/** Canonical Camelot wheel coordinates for common electronic & synthwave keys. */
export const KEY_CAMELOT: Readonly<Record<string, CamelotPosition>> = {
  // Minor (A ring)
  'Ab minor': { hour: 1, letter: 'A' },
  'G# minor': { hour: 1, letter: 'A' },
  'Eb minor': { hour: 2, letter: 'A' },
  'D# minor': { hour: 2, letter: 'A' },
  'Bb minor': { hour: 3, letter: 'A' },
  'A# minor': { hour: 3, letter: 'A' },
  'F minor': { hour: 4, letter: 'A' },
  'C minor': { hour: 5, letter: 'A' },
  'G minor': { hour: 6, letter: 'A' },
  'D minor': { hour: 7, letter: 'A' },
  'A minor': { hour: 8, letter: 'A' },
  'E minor': { hour: 9, letter: 'A' },
  'B minor': { hour: 10, letter: 'A' },
  'F# minor': { hour: 11, letter: 'A' },
  'Gb minor': { hour: 11, letter: 'A' },
  'C# minor': { hour: 12, letter: 'A' },
  'Db minor': { hour: 12, letter: 'A' },
  // Dorian / Phrygian (mapped by true key signature to parent minor A-ring slot)
  'D dorian': { hour: 8, letter: 'A' },
  'A dorian': { hour: 9, letter: 'A' },
  'E dorian': { hour: 10, letter: 'A' },
  'C dorian': { hour: 6, letter: 'A' },
  'G dorian': { hour: 7, letter: 'A' },
  'F dorian': { hour: 5, letter: 'A' },
  'E phrygian': { hour: 8, letter: 'A' },
  'A phrygian': { hour: 7, letter: 'A' },
  // Major / Lydian / Mixolydian (B ring)
  'B major': { hour: 1, letter: 'B' },
  'F# major': { hour: 2, letter: 'B' },
  'Gb major': { hour: 2, letter: 'B' },
  'Db major': { hour: 3, letter: 'B' },
  'C# major': { hour: 3, letter: 'B' },
  'Ab major': { hour: 4, letter: 'B' },
  'Eb major': { hour: 5, letter: 'B' },
  'Bb major': { hour: 6, letter: 'B' },
  'F major': { hour: 7, letter: 'B' },
  'C major': { hour: 8, letter: 'B' },
  'G major': { hour: 9, letter: 'B' },
  'D major': { hour: 10, letter: 'B' },
  'A major': { hour: 11, letter: 'B' },
  'E major': { hour: 12, letter: 'B' },
  // Lydian (mapped by true key signature to parent major B-ring slot)
  'F lydian': { hour: 8, letter: 'B' },
  'C lydian': { hour: 9, letter: 'B' },
  'G lydian': { hour: 10, letter: 'B' },
  'Ab lydian': { hour: 5, letter: 'B' },
  'Eb lydian': { hour: 6, letter: 'B' },
  'Bb lydian': { hour: 7, letter: 'B' },
}

export const DEFAULT_HARMONIC_KEYS: readonly string[] = [
  'A minor',
  'C major',
  'D minor',
  'D dorian',
  'F minor',
  'G minor',
  'C minor',
  'E minor',
  'F lydian',
  'D major',
  'Eb major',
  'Bb major',
  'G major',
  'F major',
  'A dorian',
]

export const formatCamelot = (pos: CamelotPosition): string =>
  `${pos.hour}${pos.letter}`

function hourDelta(from: number, to: number): number {
  const diff = (to - from + 12) % 12
  return diff > 6 ? diff - 12 : diff
}

/** Classify the Camelot harmonic relationship between two keys. */
export function classifyHarmonicRelation(
  fromKey: string,
  toKey: string
): HarmonicRelation {
  if (fromKey === toKey) return 'Same Key'
  const a = KEY_CAMELOT[fromKey]
  const b = KEY_CAMELOT[toKey]
  if (a === undefined || b === undefined) return 'Modal Shift'
  const delta = hourDelta(a.hour, b.hour)
  if (delta === 0 && a.letter === b.letter) return 'Modal Shift'
  if (delta === 0 && a.letter !== b.letter) {
    return b.letter === 'A' ? 'Relative Minor' : 'Relative Major'
  }
  if (delta === 1 && a.letter === b.letter) return '+5th Lift'
  if (delta === -1 && a.letter === b.letter) return '-5th Warm'
  return 'Modal Shift'
}

/**
 * Pick the next harmonically compatible key on the Camelot wheel from
 * `candidates`, preferring smooth adjacent transitions (+5th Lift, -5th Warm,
 * Relative Minor/Major, Modal Shift, or Same Key).
 */
export function pickNextHarmonicKey(
  currentKey: string,
  rng: Rng,
  candidates: readonly string[] = DEFAULT_HARMONIC_KEYS
): HarmonicPick {
  const pool = candidates.length > 0 ? candidates : DEFAULT_HARMONIC_KEYS
  const current = KEY_CAMELOT[currentKey] ?? { hour: 8, letter: 'A' }

  const compatible = pool.filter((candidate) => {
    const pos = KEY_CAMELOT[candidate]
    if (pos === undefined) return false
    const delta = Math.abs(hourDelta(current.hour, pos.hour))
    return (
      (delta === 0 && candidate !== currentKey) ||
      (delta === 1 && pos.letter === current.letter)
    )
  })

  // 85% harmonic wheel neighbors, 15% same key for meditative continuity.
  const useSame = compatible.length === 0 || rng.next() < 0.12
  const chosenKey =
    useSame && pool.includes(currentKey)
      ? currentKey
      : compatible.length > 0
        ? (compatible[Math.floor(rng.next() * compatible.length)] ?? currentKey)
        : (pool[Math.floor(rng.next() * pool.length)] ?? currentKey)

  const pos = KEY_CAMELOT[chosenKey] ?? current
  return {
    key: chosenKey,
    relation: classifyHarmonicRelation(currentKey, chosenKey),
    camelot: formatCamelot(pos),
  }
}
