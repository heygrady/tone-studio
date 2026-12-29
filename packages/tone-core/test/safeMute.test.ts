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
  test('muting ramps volume to finite silence floor (-100 dB) via safeRamp', () => {
    const channel = createMockChannel()

    safeMute(channel, true, -6)

    expect(channel.volume.cancelAndHoldAtTime).toHaveBeenCalledWith(mockNow)
    expect(channel.volume.rampTo).toHaveBeenCalledWith(-100, 0.008, mockNow)
  })

  test('unmuting ramps volume to target value via safeRamp and guards NaN', () => {
    const channel = createMockChannel()

    safeMute(channel, false, -6)
    expect(channel.volume.cancelAndHoldAtTime).toHaveBeenCalledWith(mockNow)
    expect(channel.volume.rampTo).toHaveBeenCalledWith(-6, 0.008, mockNow)

    safeMute(channel, false, Number.NaN)
    expect(channel.volume.rampTo).toHaveBeenLastCalledWith(0, 0.008, mockNow)
  })
})
