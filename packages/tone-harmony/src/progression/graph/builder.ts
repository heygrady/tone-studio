/**
 * Graph builder utilities.
 *
 * Builds weighted chord graphs from raw topology definitions.
 */

import {
  extractHarmonicFeatures,
  getTIV,
  numeralToPitchClasses,
  tivDistance,
} from '../../tiv'
import type {
  ChordEdge,
  ChordGraph,
  ChordNode,
  RawTopology,
  ValidationResult,
} from './types'

/**
 * Build a weighted graph from raw topology.
 *
 * Weights are computed using TIV distance (smoother = higher weight).
 * Chords with similar harmonic content have higher transition weights.
 *
 * @param topology - Raw topology definition
 * @returns Weighted chord graph
 *
 * @example
 * const graph = buildWeightedGraph(SYNTHWAVE_TOPOLOGY)
 */
export function buildWeightedGraph(topology: RawTopology): ChordGraph {
  const nodes = new Map<string, ChordNode>()
  const edges = new Map<string, ChordEdge[]>()

  // Build nodes with features
  for (const id of Object.keys(topology)) {
    const pitchClasses = numeralToPitchClasses(id)
    const features = extractHarmonicFeatures(pitchClasses)
    nodes.set(id, { id, features })
  }

  // Build edges with TIV-based weights
  for (const [id, data] of Object.entries(topology)) {
    const chordEdges: ChordEdge[] = []
    const fromTIV = getTIV(id)

    for (const toId of data.edges) {
      const toTIV = getTIV(toId)
      const distance = tivDistance(fromTIV, toTIV)

      // Convert distance to weight (closer = higher weight)
      // Distance typically ranges 0-6, so normalize to 0.1-1.0
      const weight = Math.max(0.1, 1 - distance / 6)
      chordEdges.push({ to: toId, weight })
    }

    edges.set(id, chordEdges)
  }

  return { nodes, edges }
}

/**
 * Validate graph connectivity.
 *
 * Checks that all nodes are reachable from the tonic chord.
 *
 * @param graph - Chord graph to validate
 * @param tonic - Tonic chord ID (default: 'i')
 * @returns Validation result with any errors
 */
export function validateConnectivity(
  graph: ChordGraph,
  tonic: string = 'i'
): ValidationResult {
  const errors: string[] = []

  // Check if tonic exists
  if (!graph.nodes.has(tonic)) {
    errors.push(`Graph must have a tonic chord '${tonic}'`)
    return { valid: false, errors }
  }

  // Check all nodes are reachable from tonic using BFS
  const visited = new Set<string>()
  const queue = [tonic]

  while (queue.length > 0) {
    const current = queue.shift()
    if (!current) continue
    if (visited.has(current)) continue
    visited.add(current)

    const nodeEdges = graph.edges.get(current) ?? []
    for (const edge of nodeEdges) {
      if (!visited.has(edge.to)) {
        queue.push(edge.to)
      }
    }
  }

  // Find unreachable nodes
  for (const nodeId of graph.nodes.keys()) {
    if (!visited.has(nodeId)) {
      errors.push(`Node '${nodeId}' not reachable from tonic`)
    }
  }

  return { valid: errors.length === 0, errors }
}

/**
 * Build and validate graph.
 *
 * Convenience function that builds the graph and logs warnings for any
 * connectivity issues.
 *
 * @param topology - Raw topology definition
 * @param tonic - Tonic chord ID (default: 'i')
 * @returns Weighted chord graph
 */
export function buildAndValidate(
  topology: RawTopology,
  tonic: string = 'i'
): ChordGraph {
  const graph = buildWeightedGraph(topology)
  const validation = validateConnectivity(graph, tonic)

  if (!validation.valid) {
    console.warn('Graph validation warnings:', validation.errors)
  }

  return graph
}

/**
 * Get total outgoing weight from a node.
 *
 * @param graph - Chord graph
 * @param nodeId - Node ID
 * @returns Total weight of outgoing edges
 */
export function getTotalWeight(graph: ChordGraph, nodeId: string): number {
  const edges = graph.edges.get(nodeId) ?? []
  return edges.reduce((sum, e) => sum + e.weight, 0)
}

/**
 * Normalize edge weights to sum to 1.0.
 *
 * @param graph - Chord graph (mutated in place)
 */
export function normalizeWeights(graph: ChordGraph): void {
  for (const [, edges] of graph.edges) {
    const total = edges.reduce((sum, e) => sum + e.weight, 0)
    if (total > 0) {
      for (const edge of edges) {
        edge.weight = edge.weight / total
      }
    }
  }
}
