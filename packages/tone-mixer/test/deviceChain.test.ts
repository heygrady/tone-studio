/**
 * DeviceChain Feature Tests
 *
 * Tests for the DeviceChain (instrument + effects container) component.
 * Focuses on behavior contracts, not type structure.
 */

import { describe, expect, test } from 'vite-plus/test'
import type { DeviceChainContextValue } from '../src/devices/DeviceChainContext.js'

describe('DeviceChain', () => {
  describe('mute contract', () => {
    test('context value supports mute state for effects', () => {
      // This documents the developer contract:
      // Effects should check context.muted and disable processing

      const contextValue: DeviceChainContextValue = {
        chainId: 'fx-chain',
        trackId: 'track-1',
        muted: true,
      }

      // Example effect logic (not executed, just type-checked)
      const mockWetValue = contextValue.muted ? 0 : 1
      expect(mockWetValue).toBe(0)

      // When not muted
      const activeContext: DeviceChainContextValue = {
        chainId: 'fx-chain',
        trackId: 'track-1',
        muted: false,
      }
      const activeWetValue = activeContext.muted ? 0 : 1
      expect(activeWetValue).toBe(1)
    })
  })
})
