import type { InstrumentControl } from '@heygrady/tone-core/nodes'
import { flush } from 'solid-js'
import { beforeEach, describe, expect, it, vi } from 'vite-plus/test'
import { InstrumentRegistry } from '../../src/primitives/index.js'

describe('InstrumentRegistry', () => {
  beforeEach(() => {
    InstrumentRegistry.clear()
  })

  const mockInstrument: InstrumentControl = {
    triggerAttack: vi.fn(),
    triggerRelease: vi.fn(),
    releaseAll: vi.fn(),
    setNote: vi.fn(),
    triggerAttackRelease: vi.fn(),
    dispose: vi.fn(),
    setParam: vi.fn(),
    getParam: vi.fn(),
  }

  it('registers and retrieves an instrument', () => {
    InstrumentRegistry.register('lead', mockInstrument)
    expect(InstrumentRegistry.get('lead')).toBe(mockInstrument)
  })

  it('unregisters an instrument', () => {
    InstrumentRegistry.register('lead', mockInstrument)
    InstrumentRegistry.unregister('lead')
    expect(InstrumentRegistry.get('lead')).toBeUndefined()
  })

  it('associates instrument with track', () => {
    InstrumentRegistry.register('lead', mockInstrument, 'track1')
    expect(InstrumentRegistry.getTrackForNode('lead')).toBe('track1')
  })

  it('returns instruments for a specific track', () => {
    InstrumentRegistry.register('lead', mockInstrument, 'track1')
    InstrumentRegistry.register('bass', mockInstrument, 'track2')

    const track1Instruments = InstrumentRegistry.getForTrack('track1')
    expect(track1Instruments.size).toBe(1)
    expect(track1Instruments.has('lead')).toBe(true)
  })

  it('warns when overwriting an instrument', () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {})
    InstrumentRegistry.register('lead', mockInstrument)
    InstrumentRegistry.register('lead', mockInstrument)
    expect(warnSpy).toHaveBeenCalledWith(
      '[InstrumentRegistry] Overwriting instrument: lead'
    )
    warnSpy.mockRestore()
  })

  describe('Reactivity', () => {
    it('is reactive in getVersion()', () => {
      const versions: number[] = []
      versions.push(InstrumentRegistry.getVersion())

      InstrumentRegistry.register('lead', mockInstrument)
      flush()
      versions.push(InstrumentRegistry.getVersion())

      InstrumentRegistry.unregister('lead')
      flush()
      versions.push(InstrumentRegistry.getVersion())

      expect(versions[1]).toBeGreaterThan(versions[0] as number)
      expect(versions[2]).toBeGreaterThan(versions[1] as number)
    })
  })
})
