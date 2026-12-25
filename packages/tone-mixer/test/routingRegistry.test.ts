/**
 * Routing Registry Tests
 *
 * Tests the routing registry behavior for Bus/Send functionality.
 */
import { describe, expect, test } from 'vite-plus/test'

import {
  clearRegistry,
  getBus,
  getBusIds,
  hasBus,
  registerBus,
  unregisterBus,
} from '../src/routing/routingRegistry.js'

describe('routing registry', () => {
  test('can register and retrieve a bus', () => {
    // Clear any existing entries
    clearRegistry()

    // Create a mock node
    const mockNode = { connect: () => {}, disconnect: () => {} }

    // Register a bus
    registerBus('test-bus', { node: mockNode as never })

    // Verify it can be found
    expect(hasBus('test-bus')).toBe(true)
    const entry = getBus('test-bus')
    expect(entry).toBeDefined()
    expect(entry?.node).toBe(mockNode)

    // Clean up
    clearRegistry()
  })

  test('can unregister a bus', () => {
    clearRegistry()

    const mockNode = { connect: () => {}, disconnect: () => {} }
    registerBus('test-bus', { node: mockNode as never })

    expect(hasBus('test-bus')).toBe(true)

    unregisterBus('test-bus')

    expect(hasBus('test-bus')).toBe(false)
    expect(getBus('test-bus')).toBeUndefined()

    clearRegistry()
  })

  test('getBusIds returns all registered bus IDs', () => {
    clearRegistry()

    const mockNode = { connect: () => {}, disconnect: () => {} }
    registerBus('bus-1', { node: mockNode as never })
    registerBus('bus-2', { node: mockNode as never })
    registerBus('bus-3', { node: mockNode as never })

    const ids = getBusIds()
    expect(ids).toHaveLength(3)
    expect(ids).toContain('bus-1')
    expect(ids).toContain('bus-2')
    expect(ids).toContain('bus-3')

    clearRegistry()
  })

  test('clearRegistry removes all buses', () => {
    const mockNode = { connect: () => {}, disconnect: () => {} }
    registerBus('bus-a', { node: mockNode as never })
    registerBus('bus-b', { node: mockNode as never })

    clearRegistry()

    expect(getBusIds()).toHaveLength(0)
    expect(hasBus('bus-a')).toBe(false)
    expect(hasBus('bus-b')).toBe(false)
  })
})
