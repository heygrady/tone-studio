/**
 * Track Instruments Tests
 *
 * Tests for track-based instrument discovery and registration in InstrumentRegistry.
 * This feature enables "layering" where multiple instruments on a
 * track are triggered together by the Sequencer.
 *
 * Architecture: Brain (Sequencer) → Registry → Body (Instruments)
 */

import { afterEach, describe, expect, test } from 'vite-plus/test'
import { InstrumentRegistry } from '../src/primitives/index.js'
import { createMockInstrumentControl } from './helpers/mocks.js'

describe('Track Instruments Feature', () => {
  afterEach(() => {
    InstrumentRegistry.clear()
  })

  describe('InstrumentRegistry track association', () => {
    test('register accepts optional trackId', () => {
      const control = createMockInstrumentControl()
      InstrumentRegistry.register('synth-1', control, 'bass-track')

      expect(InstrumentRegistry.has('synth-1')).toBe(true)
      expect(InstrumentRegistry.getTrackForNode('synth-1')).toBe('bass-track')
    })

    test('register works without trackId', () => {
      const control = createMockInstrumentControl()
      InstrumentRegistry.register('synth-2', control)

      expect(InstrumentRegistry.has('synth-2')).toBe(true)
      expect(InstrumentRegistry.getTrackForNode('synth-2')).toBeUndefined()
    })

    test('getForTrack returns instruments on track', () => {
      const control1 = createMockInstrumentControl()
      const control2 = createMockInstrumentControl()
      const control3 = createMockInstrumentControl()

      InstrumentRegistry.register('pad-1', control1, 'keys-track')
      InstrumentRegistry.register('pad-2', control2, 'keys-track')
      InstrumentRegistry.register('bass', control3, 'bass-track')

      const keysInstruments = InstrumentRegistry.getForTrack('keys-track')
      expect(keysInstruments.size).toBe(2)
      expect(keysInstruments.has('pad-1')).toBe(true)
      expect(keysInstruments.has('pad-2')).toBe(true)

      const bassInstruments = InstrumentRegistry.getForTrack('bass-track')
      expect(bassInstruments.size).toBe(1)
      expect(bassInstruments.has('bass')).toBe(true)
    })

    test('getForTrack returns empty map for unknown track', () => {
      const control = createMockInstrumentControl()
      InstrumentRegistry.register('synth', control, 'lead-track')

      const unknownTrack = InstrumentRegistry.getForTrack('unknown-track')
      expect(unknownTrack.size).toBe(0)
    })

    test('unregister clears track association', () => {
      const control = createMockInstrumentControl()
      InstrumentRegistry.register('synth', control, 'lead-track')

      expect(InstrumentRegistry.getTrackForNode('synth')).toBe('lead-track')

      InstrumentRegistry.unregister('synth')

      expect(InstrumentRegistry.has('synth')).toBe(false)
      expect(InstrumentRegistry.getTrackForNode('synth')).toBeUndefined()
    })
  })

  describe('layering behavior', () => {
    test('getForTrack enables layering pattern', () => {
      // Setup: Multiple instruments on same track (layering)
      const piano = createMockInstrumentControl()
      const pad = createMockInstrumentControl()
      const strings = createMockInstrumentControl()

      InstrumentRegistry.register('piano', piano, 'keys-track')
      InstrumentRegistry.register('pad', pad, 'keys-track')
      InstrumentRegistry.register('strings', strings, 'keys-track')

      // All three should be returned for layering
      const keysInstruments = InstrumentRegistry.getForTrack('keys-track')
      expect(keysInstruments.size).toBe(3)

      // Verify we can iterate and trigger all (layering behavior)
      const triggered: string[] = []
      for (const [id] of keysInstruments) {
        triggered.push(id)
      }
      expect(triggered).toContain('piano')
      expect(triggered).toContain('pad')
      expect(triggered).toContain('strings')
    })

    test('explicit instrumentId bypasses layering', () => {
      const piano = createMockInstrumentControl()
      const pad = createMockInstrumentControl()

      InstrumentRegistry.register('piano', piano, 'keys-track')
      InstrumentRegistry.register('pad', pad, 'keys-track')

      // Getting a specific instrument by ID returns only that one
      const specificInstrument = InstrumentRegistry.get('piano')
      expect(specificInstrument).toBe(piano)
    })
  })
})
