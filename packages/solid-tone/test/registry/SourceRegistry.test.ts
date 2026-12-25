import type { SourceControl } from '@heygrady/tone-core/nodes'
import { flush } from 'solid-js'
import { beforeEach, describe, expect, it, vi } from 'vite-plus/test'
import { SourceRegistry } from '../../src/primitives/index.js'

describe('SourceRegistry', () => {
  beforeEach(() => {
    SourceRegistry.clear()
  })

  const mockSource: SourceControl = {
    start: vi.fn(),
    stop: vi.fn(),
    dispose: vi.fn(),
    setParam: vi.fn(),
    getParam: vi.fn(),
  }

  describe('Source Management', () => {
    it('registers and retrieves a source', () => {
      SourceRegistry.register('osc1', mockSource)
      expect(SourceRegistry.get('osc1')).toBe(mockSource)
    })

    it('unregisters a source', () => {
      SourceRegistry.register('osc1', mockSource)
      SourceRegistry.unregister('osc1')
      expect(SourceRegistry.get('osc1')).toBeUndefined()
    })

    it('warns when overwriting a source', () => {
      const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {})
      SourceRegistry.register('osc1', mockSource)
      SourceRegistry.register('osc1', mockSource)
      expect(warnSpy).toHaveBeenCalledWith(
        '[SourceRegistry] Overwriting source: osc1'
      )
      warnSpy.mockRestore()
    })
  })

  describe('Track Association', () => {
    it('associates source with track', () => {
      SourceRegistry.register('osc1', mockSource, 'track1')
      expect(SourceRegistry.getTrackForNode('osc1')).toBe('track1')
    })

    it('returns sources for a specific track', () => {
      SourceRegistry.register('osc1', mockSource, 'track1')
      SourceRegistry.register('osc2', mockSource, 'track2')

      const track1Sources = SourceRegistry.getForTrack('track1')
      expect(track1Sources.size).toBe(1)
      expect(track1Sources.has('osc1')).toBe(true)
    })

    it('clears track association on unregister', () => {
      SourceRegistry.register('osc1', mockSource, 'track1')
      expect(SourceRegistry.getTrackForNode('osc1')).toBe('track1')

      SourceRegistry.unregister('osc1')
      expect(SourceRegistry.getTrackForNode('osc1')).toBeUndefined()
    })
  })

  describe('Reactivity', () => {
    it('is reactive in getVersion()', () => {
      const versions: number[] = []
      versions.push(SourceRegistry.getVersion())

      SourceRegistry.register('osc1', mockSource)
      flush()
      versions.push(SourceRegistry.getVersion())

      SourceRegistry.unregister('osc1')
      flush()
      versions.push(SourceRegistry.getVersion())

      expect(versions[1]).toBeGreaterThan(versions[0] as number)
      expect(versions[2]).toBeGreaterThan(versions[1] as number)
    })
  })
})
