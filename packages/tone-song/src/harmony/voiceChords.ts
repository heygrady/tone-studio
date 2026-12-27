import { voiceLeadLoopMidi, voicingsInRange } from '@heygrady/tone-harmony'
import { RANGES } from '../ranges.js'
import type { Chord } from './chord.js'

/** Every chord has the same number of notes, so none is louder than another. */
const VOICES = 4

/** The notes of a chord that must be heard. With five, the fifth is left out. */
function neededNotes(chord: Chord): number[] {
  const intervals =
    chord.intervals.length > VOICES
      ? chord.intervals.filter((interval) => interval !== 7)
      : chord.intervals
  return intervals.slice(0, VOICES).map((i) => (chord.root + i) % 12)
}

/** What speaks against a voicing, in half steps that the voices could move instead. */
function voicingCost(voicing: number[], chord: Chord): number {
  const { low, high } = RANGES.chords
  const sum = voicing.reduce((total, note) => total + note, 0)
  let cost = Math.abs(sum - VOICES * ((low + high) / 2)) / 4
  const span = (voicing.at(-1) ?? 0) - (voicing[0] ?? 0)
  if (span > 16) cost += span - 16
  for (const [index, note] of voicing.entries()) {
    const gap = (voicing[index + 1] ?? note + 12) - note
    // Notes that are close together are mud when they are low, and harsh on top.
    if (gap < 3) cost += index === 0 || index === VOICES - 2 ? 6 : 2
    // Two thirds make a chord sound thick.
    const third = (note - chord.root + 120) % 12
    if (
      (third === 3 || third === 4) &&
      voicing.slice(index + 1).some((other) => (other - note) % 12 === 0)
    ) {
      cost += 4
    }
  }
  return cost
}

interface Option {
  voicing: number[]
  cost: number
}

/** The best voicings of a chord by itself. */
function listOptions(chord: Chord): Option[] {
  const { low, high } = RANGES.chords
  return voicingsInRange(neededNotes(chord), low, high, VOICES)
    .map((voicing) => ({ voicing, cost: voicingCost(voicing, chord) }))
    .toSorted((a, b) => a.cost - b.cost)
    .slice(0, 16)
}

function lead(options: readonly Option[][]): number[][] {
  const costs = new Map(
    options.flatMap((option) => option.map((o) => [o.voicing, o.cost] as const))
  )
  return voiceLeadLoopMidi(
    options.map((option) => option.map((o) => o.voicing)),
    (voicing) => costs.get(voicing) ?? 0
  )
}

const idOf = (chords: readonly Chord[]): string =>
  chords.map((c) => `${c.root}:${c.intervals.join()}`).join(' ')

const cache = new Map<string, number[][]>()
const CACHE_SIZE = 200

function remember(id: string, make: () => number[][]): number[][] {
  const known = cache.get(id)
  if (known) return known
  const voicings = make()
  if (cache.size >= CACHE_SIZE) cache.clear()
  cache.set(id, voicings)
  return voicings
}

/** How many ways there are to play the same chords. */
export const INVERSIONS = 3

/**
 * How each chord of a loop is played, with as little movement as possible from one
 * to the next and back to the first. It depends on the chords alone, so the same
 * chords are played in the same way wherever the song is.
 *
 * @param inversion - 0 is the best way. 1 and 2 are the next best in which every
 * chord is played differently
 */
export function voiceChords(
  chords: readonly Chord[],
  inversion = 0
): number[][] {
  return remember(`${idOf(chords)} ${inversion}`, () => {
    const used = Array.from({ length: inversion }, (_, i) =>
      voiceChords(chords, i)
    )
    return lead(
      chords.map((chord, index) => {
        const options = listOptions(chord)
        const others = options.filter(
          ({ voicing }) =>
            !used.some((one) => one[index]?.join() === voicing.join())
        )
        return others.length > 0 ? others : options
      })
    )
  })
}

/** How many chords at most change their notes to lead to something new. */
const LEAD_IN = 4

/**
 * Lead the voices from one loop to another. The last chords are voiced again, so that
 * the way to the first chord of the next loop is as short as any other. The first
 * chord stays, because what comes before leads to it.
 *
 * @param voicings - The chords as `voiceChords` gave them
 * @param next - The first voicing of what comes next
 */
export function leadOver(
  chords: readonly Chord[],
  voicings: readonly number[][],
  next: readonly number[]
): number[][] {
  const free = Math.min(LEAD_IN, chords.length - 1)
  const kept = chords.length - free
  const from = voicings[kept - 1]
  if (free < 1 || !from) return [...voicings]
  const id = `${from.join()} ${idOf(chords.slice(kept))} ${next.join()}`
  const [, ...led] = remember(id, () =>
    lead([
      [{ voicing: from, cost: 0 }],
      ...chords.slice(kept).map(listOptions),
      [{ voicing: [...next], cost: 0 }],
    ])
  )
  return [...voicings.slice(0, kept), ...led.slice(0, free)]
}
