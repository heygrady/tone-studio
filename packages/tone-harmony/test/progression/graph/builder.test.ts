import { describe, expect, it } from 'vite-plus/test'
import {
  buildAndValidate,
  buildWeightedGraph,
  getTotalWeight,
  normalizeWeights,
  POP_MAJOR_TOPOLOGY,
  type RawTopology,
  SYNTHWAVE_TOPOLOGY,
  validateConnectivity,
} from '../../../src/progression/graph'

describe('progression/graph/builder', () => {
  describe('buildWeightedGraph', () => {
    it('creates nodes for all chords', () => {
      const graph = buildWeightedGraph(SYNTHWAVE_TOPOLOGY)
      expect(graph.nodes.size).toBe(8)
      expect(graph.nodes.has('i')).toBe(true)
      expect(graph.nodes.has('III')).toBe(true)
      expect(graph.nodes.has('V')).toBe(true)
    })

    it('creates edges with weights', () => {
      const graph = buildWeightedGraph(SYNTHWAVE_TOPOLOGY)
      const edges = graph.edges.get('i')

      expect(edges).toBeDefined()
      expect(edges?.length).toBeGreaterThan(0)
      expect(edges?.[0]?.weight).toBeGreaterThan(0)
    })

    it('nodes have harmonic features', () => {
      const graph = buildWeightedGraph(SYNTHWAVE_TOPOLOGY)
      const node = graph.nodes.get('i')

      expect(node).toBeDefined()
      expect(node?.features).toBeDefined()
      expect(node?.features.tension).toBeGreaterThanOrEqual(0)
      expect(node?.features.brightness).toBeGreaterThanOrEqual(0)
      expect(node?.features.complexity).toBeGreaterThanOrEqual(0)
    })

    it('weights are based on TIV distance', () => {
      const graph = buildWeightedGraph(SYNTHWAVE_TOPOLOGY)
      const edges = graph.edges.get('i')

      // All weights should be between 0.1 and 1.0
      for (const edge of edges ?? []) {
        expect(edge.weight).toBeGreaterThanOrEqual(0.1)
        expect(edge.weight).toBeLessThanOrEqual(1)
      }
    })
  })

  describe('validateConnectivity', () => {
    it('validates connected graph', () => {
      const graph = buildWeightedGraph(SYNTHWAVE_TOPOLOGY)
      const result = validateConnectivity(graph)

      expect(result.valid).toBe(true)
      expect(result.errors).toEqual([])
    })

    it('detects disconnected nodes', () => {
      const disconnected: RawTopology = {
        i: { quality: 'minor', edges: ['IV'] },
        IV: { quality: 'major', edges: ['i'] },
        isolated: { quality: 'major', edges: [] }, // No incoming edges
      }

      const graph = buildWeightedGraph(disconnected)
      const result = validateConnectivity(graph)

      expect(result.valid).toBe(false)
      expect(result.errors.length).toBeGreaterThan(0)
    })

    it('requires tonic i', () => {
      const noTonic: RawTopology = {
        IV: { quality: 'major', edges: ['V'] },
        V: { quality: 'major', edges: ['IV'] },
      }

      const graph = buildWeightedGraph(noTonic)
      const result = validateConnectivity(graph)

      expect(result.valid).toBe(false)
      expect(result.errors).toContain("Graph must have a tonic chord 'i'")
    })

    it('validates major topology with tonic I', () => {
      const graph = buildWeightedGraph(POP_MAJOR_TOPOLOGY)
      const result = validateConnectivity(graph, 'I')

      expect(result.valid).toBe(true)
      expect(result.errors).toEqual([])
    })

    it('uses default tonic i for backward compatibility', () => {
      const graph = buildWeightedGraph(SYNTHWAVE_TOPOLOGY)
      const result = validateConnectivity(graph)

      expect(result.valid).toBe(true)
    })

    it('reports missing major tonic when using I', () => {
      const noMajorTonic: RawTopology = {
        IV: { quality: 'major', edges: ['V'] },
        V: { quality: 'major', edges: ['IV'] },
      }

      const graph = buildWeightedGraph(noMajorTonic)
      const result = validateConnectivity(graph, 'I')

      expect(result.valid).toBe(false)
      expect(result.errors).toContain("Graph must have a tonic chord 'I'")
    })
  })

  describe('buildAndValidate', () => {
    it('returns graph for valid topology', () => {
      const graph = buildAndValidate(SYNTHWAVE_TOPOLOGY)

      expect(graph).toBeDefined()
      expect(graph.nodes.size).toBeGreaterThan(0)
      expect(graph.edges.size).toBeGreaterThan(0)
    })

    it('builds and validates major topology with tonic I', () => {
      const graph = buildAndValidate(POP_MAJOR_TOPOLOGY, 'I')

      expect(graph).toBeDefined()
      expect(graph.nodes.has('I')).toBe(true)
      expect(graph.nodes.size).toBe(7)
    })
  })

  describe('getTotalWeight', () => {
    it('sums edge weights', () => {
      const graph = buildWeightedGraph(SYNTHWAVE_TOPOLOGY)
      const total = getTotalWeight(graph, 'i')

      expect(total).toBeGreaterThan(0)
    })

    it('returns 0 for node with no edges', () => {
      const graph = buildWeightedGraph(SYNTHWAVE_TOPOLOGY)
      const total = getTotalWeight(graph, 'unknown')

      expect(total).toBe(0)
    })
  })

  describe('normalizeWeights', () => {
    it('normalizes weights to sum to 1.0', () => {
      const graph = buildWeightedGraph(SYNTHWAVE_TOPOLOGY)
      normalizeWeights(graph)

      for (const [, edges] of graph.edges) {
        if (edges.length > 0) {
          const sum = edges.reduce((acc, e) => acc + e.weight, 0)
          expect(sum).toBeCloseTo(1.0, 5)
        }
      }
    })
  })
})
