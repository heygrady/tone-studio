/**
 * Voice leading for a chord progression that repeats.
 */

import { voiceLeadingDistanceMidi } from './smooth'

/**
 * Pick one voicing for each chord of a loop, so that the voices move as little
 * as possible, also from the last chord back to the first.
 *
 * Going from chord to chord and taking the nearest voicing each time can wander
 * off, and then the way back to the first chord is long. This looks at the whole
 * loop at once. The result depends on nothing that was played before.
 *
 * @param options - For each chord, the voicings to pick from
 * @param cost - What speaks against a voicing by itself, in semitones of movement
 * @returns One voicing for each chord
 *
 * @example
 * voiceLeadLoopMidi([
 *   [[60, 64, 67], [64, 67, 72]],  // C
 *   [[65, 69, 72], [60, 65, 69]],  // F
 * ])  // → [[60, 64, 67], [60, 65, 69]]
 */
export function voiceLeadLoopMidi(
  options: readonly (readonly number[][])[],
  cost: (voicing: number[]) => number = () => 0
): number[][] {
  if (options.length === 0) return []
  if (options.some((voicings) => voicings.length === 0)) {
    throw new Error('voiceLeadLoopMidi: a chord has no voicing to pick from')
  }

  const own = options.map((voicings) => voicings.map((v) => cost(v)))
  const move = (from: number, a: number, to: number, b: number): number =>
    voiceLeadingDistanceMidi(options[from]?.[a] ?? [], options[to]?.[b] ?? [])

  const last = options.length - 1
  let bestTotal = Number.POSITIVE_INFINITY
  let bestPath: number[] = []

  // Try each voicing of the first chord, and find the cheapest way around from it.
  for (const [start] of (options[0] ?? []).entries()) {
    let totals = new Map([[start, own[0]?.[start] ?? 0]])
    const cameFrom: Map<number, number>[] = []

    for (let chord = 1; chord <= last; chord++) {
      const next = new Map<number, number>()
      const from = new Map<number, number>()
      for (const [b] of (options[chord] ?? []).entries()) {
        for (const [a, total] of totals) {
          const sum =
            total + move(chord - 1, a, chord, b) + (own[chord]?.[b] ?? 0)
          if (sum < (next.get(b) ?? Number.POSITIVE_INFINITY)) {
            next.set(b, sum)
            from.set(b, a)
          }
        }
      }
      totals = next
      cameFrom.push(from)
    }

    for (const [end, total] of totals) {
      const sum = total + move(last, end, 0, start)
      if (sum >= bestTotal) continue
      bestTotal = sum
      bestPath = [end]
      for (const from of cameFrom.toReversed()) {
        bestPath.unshift(from.get(bestPath[0] ?? 0) ?? 0)
      }
    }
  }

  return bestPath.map((voicing, chord) => options[chord]?.[voicing] ?? [])
}
