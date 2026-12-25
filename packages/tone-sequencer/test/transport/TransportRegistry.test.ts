import type { SourceControl } from '@heygrady/tone-core/nodes'
import { flush } from 'solid-js'
import { beforeEach, describe, expect, it, vi } from 'vite-plus/test'
import { TransportRegistry } from '../../src/transport/TransportRegistry.js'

describe('TransportRegistry', () => {
  beforeEach(() => {
    TransportRegistry.clear()
  })

  const mockEvent: SourceControl = {
    start: vi.fn(),
    stop: vi.fn(),
    dispose: vi.fn(),
    setParam: vi.fn(),
    getParam: vi.fn(),
  }

  it('registers and retrieves an event', () => {
    TransportRegistry.register('loop1', mockEvent)
    expect(TransportRegistry.get('loop1')).toBe(mockEvent)
  })

  it('unregisters an event', () => {
    TransportRegistry.register('loop1', mockEvent)
    TransportRegistry.unregister('loop1')
    expect(TransportRegistry.get('loop1')).toBeUndefined()
  })

  it('associates event with track', () => {
    TransportRegistry.register('loop1', mockEvent, 'track1')
    expect(TransportRegistry.getTrackForNode('loop1')).toBe('track1')
  })

  it('returns events for a specific track', () => {
    TransportRegistry.register('loop1', mockEvent, 'track1')
    TransportRegistry.register('loop2', mockEvent, 'track2')

    const track1Events = TransportRegistry.getForTrack('track1')
    expect(track1Events.size).toBe(1)
    expect(track1Events.has('loop1')).toBe(true)
  })

  it('clears track association on unregister', () => {
    TransportRegistry.register('loop1', mockEvent, 'track1')
    expect(TransportRegistry.getTrackForNode('loop1')).toBe('track1')

    TransportRegistry.unregister('loop1')
    expect(TransportRegistry.getTrackForNode('loop1')).toBeUndefined()
  })

  it('warns when overwriting an event', () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {})
    TransportRegistry.register('loop1', mockEvent)
    TransportRegistry.register('loop1', mockEvent)
    expect(warnSpy).toHaveBeenCalledWith(
      '[TransportRegistry] Overwriting event: loop1'
    )
    warnSpy.mockRestore()
  })

  describe('Reactivity', () => {
    it('is reactive in getVersion()', () => {
      const versions: number[] = []
      versions.push(TransportRegistry.getVersion())

      TransportRegistry.register('loop1', mockEvent)
      flush()
      versions.push(TransportRegistry.getVersion())

      TransportRegistry.unregister('loop1')
      flush()
      versions.push(TransportRegistry.getVersion())

      expect(versions[1]).toBeGreaterThan(versions[0] as number)
      expect(versions[2]).toBeGreaterThan(versions[1] as number)
    })
  })
})
