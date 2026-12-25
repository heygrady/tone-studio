import { describe, expect, it } from 'vite-plus/test'
import {
  buildAndValidate,
  CHILLWAVE_TOPOLOGY,
  getChordIds,
  getChordQuality,
  getTransitions,
  POP_MAJOR_TOPOLOGY,
  SYNTHWAVE_TOPOLOGY,
} from '../../../src/progression/graph'

describe('progression/graph/topology', () => {
  describe('SYNTHWAVE_TOPOLOGY', () => {
    it('has tonic i', () => {
      expect(SYNTHWAVE_TOPOLOGY.i).toBeDefined()
    })

    it('has expected chords', () => {
      const chords = getChordIds(SYNTHWAVE_TOPOLOGY)
      expect(chords).toContain('i')
      expect(chords).toContain('III')
      expect(chords).toContain('VI')
      expect(chords).toContain('VII')
    })

    it('tonic has transitions', () => {
      const transitions = getTransitions(SYNTHWAVE_TOPOLOGY, 'i')
      expect(transitions.length).toBeGreaterThan(0)
      expect(transitions).toContain('III')
    })

    it('V resolves to i', () => {
      const transitions = getTransitions(SYNTHWAVE_TOPOLOGY, 'V')
      expect(transitions).toContain('i')
    })
  })

  describe('getChordIds', () => {
    it('returns all chord IDs', () => {
      const ids = getChordIds(SYNTHWAVE_TOPOLOGY)
      expect(ids.length).toBe(8)
    })
  })

  describe('getTransitions', () => {
    it('returns empty array for unknown chord', () => {
      const transitions = getTransitions(SYNTHWAVE_TOPOLOGY, 'unknown')
      expect(transitions).toEqual([])
    })

    it('returns transitions for known chord', () => {
      const transitions = getTransitions(SYNTHWAVE_TOPOLOGY, 'III')
      expect(transitions.length).toBeGreaterThan(0)
    })
  })

  describe('CHILLWAVE_TOPOLOGY', () => {
    it('has tonic i', () => {
      expect(CHILLWAVE_TOPOLOGY.i).toBeDefined()
    })

    it('builds a valid graph with all nodes reachable from i', () => {
      const graph = buildAndValidate(CHILLWAVE_TOPOLOGY)
      expect(graph.nodes.size).toBe(7)
    })

    it('has expected chords', () => {
      const chords = getChordIds(CHILLWAVE_TOPOLOGY)
      expect(chords).toContain('i')
      expect(chords).toContain('III')
      expect(chords).toContain('VI')
      expect(chords).toContain('VII')
    })
  })

  describe('POP_MAJOR_TOPOLOGY', () => {
    it('has tonic I', () => {
      expect(POP_MAJOR_TOPOLOGY.I).toBeDefined()
    })

    it('builds a valid graph with all nodes reachable from I', () => {
      const graph = buildAndValidate(POP_MAJOR_TOPOLOGY, 'I')
      expect(graph.nodes.size).toBe(7)
    })

    it('has expected chords', () => {
      const chords = getChordIds(POP_MAJOR_TOPOLOGY)
      expect(chords).toContain('I')
      expect(chords).toContain('IV')
      expect(chords).toContain('V')
      expect(chords).toContain('vi')
    })

    it('has diminished vii', () => {
      expect(getChordQuality(POP_MAJOR_TOPOLOGY, 'vii')).toBe('diminished')
    })
  })

  describe('getChordQuality', () => {
    it('returns minor for lowercase', () => {
      expect(getChordQuality(SYNTHWAVE_TOPOLOGY, 'i')).toBe('minor')
      expect(getChordQuality(SYNTHWAVE_TOPOLOGY, 'iv')).toBe('minor')
    })

    it('returns major for uppercase', () => {
      expect(getChordQuality(SYNTHWAVE_TOPOLOGY, 'III')).toBe('major')
      expect(getChordQuality(SYNTHWAVE_TOPOLOGY, 'V')).toBe('major')
    })

    it('defaults to major for unknown', () => {
      expect(getChordQuality(SYNTHWAVE_TOPOLOGY, 'unknown')).toBe('major')
    })
  })
})
