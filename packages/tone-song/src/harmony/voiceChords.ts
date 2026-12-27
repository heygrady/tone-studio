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

const cache = new Map<string, number[][]>()
const CACHE_SIZE = 200

/**
 * How each chord of a loop is played, with as little movement as possible from one
 * to the next and back to the first. It depends on the chords alone, so the same
 * chords are played in the same way wherever the song is.
 */
export function voiceChords(chords: readonly Chord[]): number[][] {
  const id = chords.map((c) => `${c.root}:${c.intervals.join()}`).join(' ')
  const known = cache.get(id)
  if (known) return known

  const { low, high } = RANGES.chords
  const options = chords.map((chord) => {
    const costs = voicingsInRange(neededNotes(chord), low, high, VOICES).map(
      (voicing) => ({ voicing, cost: voicingCost(voicing, chord) })
    )
    return costs.toSorted((a, b) => a.cost - b.cost).slice(0, 16)
  })
  const costs = new Map(
    options.flatMap((option) => option.map((o) => [o.voicing, o.cost] as const))
  )
  const voicings = voiceLeadLoopMidi(
    options.map((option) => option.map((o) => o.voicing)),
    (voicing) => costs.get(voicing) ?? 0
  )

  if (cache.size >= CACHE_SIZE) cache.clear()
  cache.set(id, voicings)
  return voicings
}
