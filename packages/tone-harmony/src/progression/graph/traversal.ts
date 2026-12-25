/**
 * Graph traversal utilities.
 *
 * Provides algorithms for walking chord graphs to generate progressions.
 */

import type { Rng } from '@heygrady/tone-math'
import { getTIV, tivDistance } from '../../tiv'
import type { ChordGraph } from './types'

/**
 * Select next chord weighted by edge weights and optional target.
 *
 * When a target is specified, edges closer to the target get a boost.
 *
 * @param from - Current chord ID
 * @param graph - Chord graph
 * @param targetChord - Target chord for directional selection (or null)
 * @param rng - Seeded random number generator (REQUIRED)
 * @returns Next chord ID
 */
export function selectNextChord(
  from: string,
  graph: ChordGraph,
  targetChord: string | null,
  rng: Rng
): string {
  const edges = graph.edges.get(from)
  if (!edges || edges.length === 0) return from

  // Adjust weights based on distance to target
  const adjustedEdges = edges.map((edge) => {
    let weight = edge.weight

    if (targetChord) {
      const edgeTIV = getTIV(edge.to)
      const targetTIV = getTIV(targetChord)
      const distance = tivDistance(edgeTIV, targetTIV)

      // Boost weight for edges closer to target
      const distanceFactor = Math.max(0.5, 1 - distance / 6)
      weight *= distanceFactor
    }

    return { ...edge, weight }
  })

  // Weighted random selection
  const totalWeight = adjustedEdges.reduce((sum, e) => sum + e.weight, 0)
  if (totalWeight === 0) {
    return edges[0]?.to ?? from
  }

  let random = rng.next() * totalWeight

  for (const edge of adjustedEdges) {
    random -= edge.weight
    if (random <= 0) return edge.to
  }

  return edges[0]?.to ?? from
}

/**
 * Generate a path from start to target.
 *
 * Uses weighted random selection with directional bias toward the target.
 *
 * @param start - Starting chord ID
 * @param target - Target chord ID
 * @param graph - Chord graph
 * @param rng - Seeded random number generator (REQUIRED)
 * @param maxSteps - Maximum steps (default: 8)
 * @returns Array of chord IDs forming the path
 *
 * @example
 * import { Rng } from '@heygrady/tone-math'
 * const rng = new Rng('my-seed')
 * const path = generatePath('i', 'V', graph, rng)
 */
export function generatePath(
  start: string,
  target: string,
  graph: ChordGraph,
  rng: Rng,
  maxSteps: number = 8
): string[] {
  const path: string[] = [start]
  let current = start

  for (let step = 0; step < maxSteps; step++) {
    if (current === target) break

    current = selectNextChord(current, graph, target, rng)
    path.push(current)
  }

  return path
}

/**
 * Check if current chord has reached target.
 *
 * Returns true if current equals target OR if target is adjacent.
 *
 * @param current - Current chord ID
 * @param target - Target chord ID
 * @param graph - Chord graph
 * @returns true if target is reached or adjacent
 */
export function hasReachedTarget(
  current: string,
  target: string,
  graph: ChordGraph
): boolean {
  if (current === target) return true

  // Also check if target is adjacent
  const edges = graph.edges.get(current)
  return edges?.some((e) => e.to === target) ?? false
}

/**
 * Generate a random walk of specified length.
 *
 * Walks the graph without a target, using only edge weights.
 *
 * @param start - Starting chord ID
 * @param length - Number of chords in the walk
 * @param graph - Chord graph
 * @param rng - Seeded random number generator (REQUIRED)
 * @returns Array of chord IDs
 *
 * @example
 * import { Rng } from '@heygrady/tone-math'
 * const rng = new Rng('my-seed')
 * const walk = randomWalk('i', 8, graph, rng)
 */
export function randomWalk(
  start: string,
  length: number,
  graph: ChordGraph,
  rng: Rng
): string[] {
  const path: string[] = [start]
  let current = start

  for (let i = 1; i < length; i++) {
    current = selectNextChord(current, graph, null, rng)
    path.push(current)
  }

  return path
}

/**
 * Generate a phrase that ends on tonic.
 *
 * Creates a progression that naturally resolves to the tonic chord.
 *
 * @param start - Starting chord ID
 * @param length - Approximate phrase length
 * @param graph - Chord graph
 * @param rng - Seeded random number generator (REQUIRED)
 * @param tonic - Tonic chord ID (default: 'i')
 * @returns Array of chord IDs ending on tonic
 */
export function generateTonicPhrase(
  start: string,
  length: number,
  graph: ChordGraph,
  rng: Rng,
  tonic: string = 'i'
): string[] {
  // Walk most of the phrase randomly
  const walkLength = Math.max(1, length - 2)
  const walk = randomWalk(start, walkLength, graph, rng)

  // Then path toward tonic
  const lastChord = walk[walk.length - 1] ?? start
  const resolution = generatePath(lastChord, tonic, graph, rng, 4)

  // Combine, avoiding duplicate of the joining chord
  const phrase = [...walk, ...resolution.slice(1)]

  // Ensure phrase ends on tonic
  if (phrase[phrase.length - 1] !== tonic) {
    phrase.push(tonic)
  }

  return phrase
}

/**
 * Get available transitions from a chord.
 *
 * @param graph - Chord graph
 * @param chordId - Current chord ID
 * @returns Array of { chord, weight } pairs
 */
export function getAvailableTransitions(
  graph: ChordGraph,
  chordId: string
): { chord: string; weight: number }[] {
  const edges = graph.edges.get(chordId) ?? []
  return edges.map((e) => ({ chord: e.to, weight: e.weight }))
}
