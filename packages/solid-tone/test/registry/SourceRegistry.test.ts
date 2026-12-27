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
