/**
 * safeMute — Unit Tests
 *
 * Tests for the safeMute utility that ramps volume instead of toggling
 * the boolean mute property, preventing audible clicks.
 */

import { describe, expect, test, vi } from 'vite-plus/test'

const { mockNow } = vi.hoisted(() => ({ mockNow: 0.5 }))

vi.mock('tone', () => ({
  now: () => mockNow,
}))

import { safeMute } from '../src/nodes/safeMute.js'

function createMockChannel() {
  return {
    volume: {
      cancelAndHoldAtTime: vi.fn(),
      rampTo: vi.fn(),
    },
  } as unknown as Parameters<typeof safeMute>[0]
}

describe('safeMute', () => {
  test('muting ramps volume to negative infinity', () => {
    const channel = createMockChannel()

    safeMute(channel, true, -6)

    expect(channel.volume.cancelAndHoldAtTime).toHaveBeenCalledWith(mockNow)
    expect(channel.volume.rampTo).toHaveBeenCalledWith(-Infinity, 0.008)
  })

  test('unmuting ramps volume to target value', () => {
    const channel = createMockChannel()

    safeMute(channel, false, -6)

    expect(channel.volume.cancelAndHoldAtTime).toHaveBeenCalledWith(mockNow)
    expect(channel.volume.rampTo).toHaveBeenCalledWith(-6, 0.008)
  })
})
