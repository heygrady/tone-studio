import { flush } from 'solid-js'
import { beforeEach, describe, expect, it, vi } from 'vite-plus/test'
import {
  type TrackControl,
  TrackRegistry,
} from '../src/routing/TrackRegistry.js'

describe('TrackRegistry', () => {
  beforeEach(() => {
    TrackRegistry.clear()
  })

  const mockTrack: TrackControl = {
    setVolume: vi.fn(),
    setPan: vi.fn(),
    setMute: vi.fn(),
    setSolo: vi.fn(),
    safeMute: vi.fn(),
    dispose: vi.fn(),
  }

  describe('Track Management', () => {
    it('registers and retrieves a track', () => {
      TrackRegistry.register('track1', mockTrack)
      expect(TrackRegistry.get('track1')).toBe(mockTrack)
    })

    it('unregisters a track', () => {
      TrackRegistry.register('track1', mockTrack)
      TrackRegistry.unregister('track1')
      expect(TrackRegistry.get('track1')).toBeUndefined()
    })

    it('warns when overwriting a track', () => {
      const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {})
      TrackRegistry.register('track1', mockTrack)
      TrackRegistry.register('track1', mockTrack)
      expect(warnSpy).toHaveBeenCalledWith(
        '[TrackRegistry] Overwriting track: track1'
      )
      warnSpy.mockRestore()
    })
  })

  describe('Reactivity', () => {
    it('is reactive in getVersion()', () => {
      const versions: number[] = []
      versions.push(TrackRegistry.getVersion())

      TrackRegistry.register('track1', mockTrack)
      flush()
      versions.push(TrackRegistry.getVersion())

      TrackRegistry.unregister('track1')
      flush()
      versions.push(TrackRegistry.getVersion())

      expect(versions[1]).toBeGreaterThan(versions[0] as number)
      expect(versions[2]).toBeGreaterThan(versions[1] as number)
    })
  })
})
