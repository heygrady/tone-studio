import { STEPS_PER_BAR } from '@heygrady/tone-midi'
import { isStrongBeat } from '@heygrady/tone-rhythm'
import type { DrumVoice } from '../drums.js'
import type { Stroke } from './readRow.js'

/**
 * What a repeat can do instead of playing the same again. A turn changes only the
 * second half of a pattern, so that it is still heard as the same one.
 */

/** Numbers from 0 to 1 for one turn, each with a name of its own. */
export type Roll = (what: string) => number

type Turn<T> = (notes: readonly T[], end: number, roll: Roll) => T[]

/** Take the first turn that changes anything, from the one that was drawn on. */
function takeTurn<T>(
  turns: readonly Turn<T>[],
  notes: readonly T[],
  end: number,
  roll: Roll
): T[] {
  const drawn = Math.floor(roll('turn') * turns.length)
  for (let index = 0; index < turns.length; index++) {
    const turned = turns[(drawn + index) % turns.length]?.(notes, end, roll)
    if (turned && JSON.stringify(turned) !== JSON.stringify(notes)) {
      return turned
    }
  }
  return [...notes]
}

/** Notes on a beat and loud notes carry the groove. The others are loose. */
function isLoose({ step, mark }: Stroke): boolean {
  return !isStrongBeat(step) && mark !== 'loud'
}

function isLate({ step }: Stroke, end: number): boolean {
  return step >= end / 2
}

/** The last quarter of a pattern, but never more than a bar. */
function isLast({ step }: Stroke, end: number): boolean {
  return step >= end - Math.min(STEPS_PER_BAR, end / 4)
}

/** Keep the rhythm of the second half, and play its notes from the back. */
const backwards: Turn<Stroke> = (notes, end) => {
  const late = notes.filter((note) => isLate(note, end))
  return notes.map((note) => {
    if (!isLate(note, end)) return note
    const { digit, octave } = late.at(-1 - late.indexOf(note)) ?? note
    return { ...note, digit, octave }
  })
}

const octaveUp =
  (picks: (note: Stroke, end: number) => boolean): Turn<Stroke> =>
  (notes, end) =>
    notes.map((note) =>
      picks(note, end)
        ? { ...note, octave: note.octave + (note.digit > 7 ? -1 : 1) }
        : note
    )

/** Where a number of the chord goes with one step up, on the notes of the chord. */
const UP: Partial<Record<number, number>> = {
  1: 3,
  2: 4,
  3: 5,
  4: 6,
  5: 8,
  6: 8,
  7: 8,
  8: 10,
  9: 11,
}
const DOWN: Partial<Record<number, number>> = {
  1: -2,
  2: 1,
  3: 1,
  4: 3,
  5: 3,
  6: 5,
  7: 5,
  8: 5,
  9: 8,
}

/** Move the second half up or down: by a step of the chord, or by some of the key. */
const move =
  (steps: 'chord' | 'key', choices: readonly number[]): Turn<Stroke> =>
  (notes, end, roll) => {
    const by = choices[Math.floor(roll('move') * choices.length)] ?? 0
    return notes.map((note) => {
      if (!isLate(note, end)) return note
      const { octave } = note
      const digit =
        steps === 'key'
          ? note.digit + by
          : ((by > 0 ? UP : DOWN)[note.digit] ?? note.digit)
      if (digit > 9) return { ...note, digit: digit - 7, octave: octave + 1 }
      if (digit < 1) return { ...note, digit: digit + 7, octave: octave - 1 }
      return { ...note, digit }
    })
  }

/** The loose notes at the end rest, and leave room for what comes. */
const makeRoom: Turn<Stroke> = (notes, end) =>
  notes.filter((note) => !(isLast(note, end) && isLoose(note)))

/** The loose notes at the end go to the fifth, and lead on from there. */
const leadOn: Turn<Stroke> = (notes, end) =>
  notes.map((note) =>
    isLast(note, end) && isLoose(note) ? { ...note, digit: 5 } : note
  )

/** After the first note of the second half, a melody is silent. */
const breakOff: Turn<Stroke> = (notes, end) => {
  const first = notes.find((note) => isLate(note, end))
  return notes.filter((note) => !isLate(note, end) || note === first)
}

type TurnsOf = (steps: 'chord' | 'key') => readonly Turn<Stroke>[]

const TUNES: Record<'bass' | 'arp' | 'lead', TurnsOf> = {
  bass: (steps) => [
    octaveUp((note, end) => isLate(note, end) && isLoose(note)),
    makeRoom,
    // The fifth of the key does not fit every chord.
    ...(steps === 'chord' ? [leadOn] : []),
  ],
  arp: (steps) => [backwards, octaveUp(isLate), move(steps, [2, -2])],
  lead: (steps) => [backwards, move(steps, [1, 2, -1, -2]), breakOff],
}

export function turnTune(
  part: keyof typeof TUNES,
  steps: 'chord' | 'key',
  notes: readonly Stroke[],
  end: number,
  roll: Roll
): Stroke[] {
  return takeTurn(TUNES[part](steps), notes, end, roll)
}

/** A long chord is struck once more, softly, before it ends. */
const strikeAgain: Turn<Stroke> = (notes, end, roll) => {
  const at = end - (roll('where') < 0.5 ? 2 : 6)
  return notes.flatMap((note) => {
    const played = at - note.step
    if (played < 4 || played >= note.length) return [note]
    const rest = { step: at, length: note.length - played }
    return [
      { ...note, length: played },
      { ...note, ...rest, mark: 'soft' as const },
    ]
  })
}

/** One short chord in the second half rests. */
const skipOne: Turn<Stroke> = (notes, end, roll) => {
  const short = notes.filter(
    (note) => isLate(note, end) && isLoose(note) && note.length <= 2
  )
  const skipped = short[Math.floor(roll('where') * short.length)]
  return notes.filter((note) => note !== skipped)
}

export function turnChords(
  notes: readonly Stroke[],
  end: number,
  roll: Roll
): Stroke[] {
  return takeTurn([strikeAgain, skipOne], notes, end, roll)
}

export interface Hit extends Stroke {
  voice: DrumVoice
}

/** The drums that keep the time. They can stop for a moment without a hole. */
const TIME: readonly DrumVoice[] = ['hat', 'open', 'ride', 'shaker', 'tamb']

const HIT = { digit: 0, octave: 0, slides: false }

/** The hats stop for the last beat. */
const stopTime: Turn<Hit> = (hits, end) =>
  hits.filter(
    (hit) =>
      !isLast(hit, end) || !TIME.includes(hit.voice) || hit.mark === 'loud'
  )

/** An open hat on the last eighth pulls into the next bar. */
const openHat: Turn<Hit> = (hits, end) => {
  const at = end - 2
  const isHat = ({ voice }: Hit): boolean => voice === 'hat' || voice === 'open'
  if (!hits.some(isHat)) return [...hits]
  return [
    ...hits.filter((hit) => !isHat(hit) || hit.step < at),
    { ...HIT, voice: 'open', step: at, length: 2, mark: 'normal' },
  ]
}

/** Two soft snares, where neither kick nor snare plays. Thin music has fewer. */
const ghosts =
  (density: number): Turn<Hit> =>
  (hits, end, roll) => {
    if (!hits.some(({ voice }) => voice === 'snare')) return [...hits]
    if (roll('ghosts') >= density) return [...hits]
    const free = [end - 7, end - 5, end - 3, end - 1].filter(
      (step) =>
        !hits.some(
          (hit) =>
            hit.step === step && (hit.voice === 'kick' || hit.voice === 'snare')
        )
    )
    const first = Math.floor(roll('where') * free.length)
    return [
      ...hits,
      ...[free[first], free[(first + 2) % free.length]]
        .filter((step, index, all) => all.indexOf(step) === index)
        .flatMap((step): Hit[] =>
          step === undefined
            ? []
            : [{ ...HIT, voice: 'snare', step, length: 1, mark: 'soft' }]
        ),
    ]
  }

/** The kick never changes. It is what everything else leans on. */
export function turnDrums(
  hits: readonly Hit[],
  end: number,
  density: number,
  roll: Roll
): Hit[] {
  return takeTurn([ghosts(density), openHat, stopTime], hits, end, roll)
}
