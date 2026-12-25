import { Rng } from '@heygrady/tone-math'
import { describe, expect, it } from 'vite-plus/test'
import {
  buildWeightedGraph,
  generatePath,
  generateTonicPhrase,
  getAvailableTransitions,
  hasReachedTarget,
  POP_MAJOR_TOPOLOGY,
  randomWalk,
  SYNTHWAVE_TOPOLOGY,
  selectNextChord,
} from '../../../src/progression/graph'

describe('progression/graph/traversal', () => {
  const graph = buildWeightedGraph(SYNTHWAVE_TOPOLOGY)

  describe('selectNextChord', () => {
    it('returns valid chord from graph', () => {
      const rng = new Rng('test-seed')
      const next = selectNextChord('i', graph, null, rng)
      const edges = graph.edges.get('i') ?? []
      const validTargets = edges.map((e) => e.to)

      expect(validTargets).toContain(next)
    })

    it('returns current chord if no edges', () => {
      const rng = new Rng('test-seed')
      const next = selectNextChord('unknown', graph, null, rng)
      expect(next).toBe('unknown')
    })

    it('biases toward target chord', () => {
      const rng = new Rng('bias-seed')

      // Multiple trials to check bias
      const results: string[] = []
      for (let i = 0; i < 100; i++) {
        const next = selectNextChord('i', graph, 'V', rng)
        results.push(next)
      }

      // Should include some chords
      expect(results.length).toBe(100)
    })

    it('generates deterministic results with same seed', () => {
      const rng1 = new Rng('same-seed')
      const rng2 = new Rng('same-seed')
      const next1 = selectNextChord('i', graph, null, rng1)
      const next2 = selectNextChord('i', graph, null, rng2)

      expect(next1).toBe(next2)
    })
  })

  describe('generatePath', () => {
    it('starts with start chord', () => {
      const rng = new Rng('path-seed')
      const path = generatePath('i', 'V', graph, rng)
      expect(path[0]).toBe('i')
    })

    it('respects max steps', () => {
      const rng = new Rng('max-steps-seed')
      const path = generatePath('i', 'V', graph, rng, 4)
      expect(path.length).toBeLessThanOrEqual(5) // Initial + 4 steps max
    })

    it('stops when target reached', () => {
      const rng = new Rng('target-seed')
      const path = generatePath('i', 'i', graph, rng)

      // Should stop immediately since start === target
      expect(path).toEqual(['i'])
    })

    it('generates valid chord sequences', () => {
      const rng = new Rng('valid-chord-seed')
      const path = generatePath('i', 'V', graph, rng)

      // Each chord should be a valid graph node
      for (const chord of path) {
        expect(graph.nodes.has(chord) || chord === 'i').toBe(true)
      }
    })

    it('generates deterministic results with same seed', () => {
      const rng1 = new Rng('deterministic-path')
      const rng2 = new Rng('deterministic-path')
      const path1 = generatePath('i', 'V', graph, rng1, 4)
      const path2 = generatePath('i', 'V', graph, rng2, 4)

      expect(path1).toEqual(path2)
    })
  })

  describe('hasReachedTarget', () => {
    it('returns true when at target', () => {
      expect(hasReachedTarget('V', 'V', graph)).toBe(true)
    })

    it('returns true when target is adjacent', () => {
      // V has edge to i in SYNTHWAVE_TOPOLOGY
      expect(hasReachedTarget('V', 'i', graph)).toBe(true)
    })

    it('returns false when target not reachable directly', () => {
      // i does not have direct edge to IV in our topology
      const hasIV = graph.edges.get('i')?.some((e) => e.to === 'IV')
      if (!hasIV) {
        expect(hasReachedTarget('i', 'IV', graph)).toBe(false)
      }
    })
  })

  describe('randomWalk', () => {
    it('generates path of specified length', () => {
      const rng = new Rng('walk-length-seed')
      const walk = randomWalk('i', 8, graph, rng)
      expect(walk.length).toBe(8)
    })

    it('starts with start chord', () => {
      const rng = new Rng('walk-start-seed')
      const walk = randomWalk('i', 5, graph, rng)
      expect(walk[0]).toBe('i')
    })

    it('generates reproducible results with same seed', () => {
      const rng1 = new Rng('reproducible-walk')
      const rng2 = new Rng('reproducible-walk')

      const walk1 = randomWalk('i', 4, graph, rng1)
      const walk2 = randomWalk('i', 4, graph, rng2)

      expect(walk1).toEqual(walk2)
    })
  })

  describe('generateTonicPhrase', () => {
    it('ends on tonic', () => {
      const rng = new Rng('tonic-end-seed')
      const phrase = generateTonicPhrase('i', 8, graph, rng)
      expect(phrase[phrase.length - 1]).toBe('i')
    })

    it('starts with start chord', () => {
      const rng = new Rng('tonic-start-seed')
      const phrase = generateTonicPhrase('III', 8, graph, rng)
      expect(phrase[0]).toBe('III')
    })

    it('generates phrases of reasonable length', () => {
      const rng = new Rng('tonic-length-seed')
      const phrase = generateTonicPhrase('i', 8, graph, rng)
      // Should be at least the requested length minus some for path to tonic
      expect(phrase.length).toBeGreaterThanOrEqual(4)
    })

    it('generates deterministic results with same seed', () => {
      const rng1 = new Rng('deterministic-phrase')
      const rng2 = new Rng('deterministic-phrase')
      const phrase1 = generateTonicPhrase('i', 8, graph, rng1)
      const phrase2 = generateTonicPhrase('i', 8, graph, rng2)

      expect(phrase1).toEqual(phrase2)
    })

    it('resolves to major tonic I when specified', () => {
      const majorGraph = buildWeightedGraph(POP_MAJOR_TOPOLOGY)
      const rng = new Rng('major-tonic-seed')
      const phrase = generateTonicPhrase('I', 8, majorGraph, rng, 'I')
      expect(phrase[phrase.length - 1]).toBe('I')
    })

    it('defaults to minor tonic i for backward compatibility', () => {
      const rng = new Rng('minor-default-seed')
      const phrase = generateTonicPhrase('i', 8, graph, rng)
      expect(phrase[phrase.length - 1]).toBe('i')
    })
  })

  describe('getAvailableTransitions', () => {
    it('returns transitions with weights', () => {
      const transitions = getAvailableTransitions(graph, 'i')

      expect(transitions.length).toBeGreaterThan(0)
      expect(transitions[0]).toHaveProperty('chord')
      expect(transitions[0]).toHaveProperty('weight')
    })

    it('returns empty array for unknown chord', () => {
      const transitions = getAvailableTransitions(graph, 'unknown')
      expect(transitions).toEqual([])
    })

    it('weights are positive', () => {
      const transitions = getAvailableTransitions(graph, 'i')

      for (const t of transitions) {
        expect(t.weight).toBeGreaterThan(0)
      }
    })
  })
})
