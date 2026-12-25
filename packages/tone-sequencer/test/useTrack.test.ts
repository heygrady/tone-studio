/**
 * useTrack Tests
 *
 * Verifies event scheduling, index management, and clearing logic
 * for the useTrack hook's data structures (Set, StepFrameIndex, WindowFrameIndex).
 */

import { beforeEach, describe, expect, it, vi } from 'vite-plus/test'

// ── Mocks ────────────────────────────────────────────────────────────────────

// Mock transport with schedule/clear tracking
const mockTransport = vi.hoisted(() => ({
  schedule: vi.fn((_cb: unknown, _time: unknown) => 0),
  clear: vi.fn(),
}))

let nextEventId = 100
mockTransport.schedule.mockImplementation(() => nextEventId++)

vi.mock('tone', () => ({
  getContext: () => ({ transport: mockTransport }),
}))

vi.mock('@heygrady/solid-tone/primitives', () => ({
  useTrackId: () => () => 'test-track',
  InstrumentRegistry: {
    getForTrack: () => new Map([['inst-1', { triggerAttackRelease: vi.fn() }]]),
  },
}))

vi.mock('../src/profiling/cascadeProfiler.js', () => ({
  _cascade: {
    schedTime: 0,
    schedCount: 0,
  },
}))

// Import after mocks are hoisted
import { useTrack } from '../src/useTrack.js'

// ── Helpers ──────────────────────────────────────────────────────────────────

function makeEvent(time: string) {
  return { pitch: 60, time, duration: '0:1:0', velocity: 0.8 }
}

// ── Tests ────────────────────────────────────────────────────────────────────

describe('useTrack', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    nextEventId = 100
  })

  describe('clearEventsAfterStep', () => {
    it('clears steps at and after cutover, leaves earlier steps intact', () => {
      const track = useTrack()
      const windowKey = 'clip1:0:1'

      // Schedule events at steps 0:0:0 (step 0), 0:2:0 (step 8), 1:0:0 (step 16)
      track.scheduleEvents(
        [makeEvent('0:0:0'), makeEvent('0:2:0'), makeEvent('1:0:0')],
        windowKey
      )
      // IDs assigned: 100, 101, 102
      mockTransport.clear.mockClear()

      // Clear at step 8 — should clear step 8 (id 101) and step 16 (id 102)
      track.clearEventsAfterStep(8)

      expect(mockTransport.clear).toHaveBeenCalledTimes(2)
      expect(mockTransport.clear).toHaveBeenCalledWith(101)
      expect(mockTransport.clear).toHaveBeenCalledWith(102)
    })

    it('prunes empty Sets from windowFrameIndex after clearing all steps in a window', () => {
      const track = useTrack()
      const windowKey = 'clip1:1:2'

      // Schedule events only at step 16 (1:0:0)
      track.scheduleEvents([makeEvent('1:0:0')], windowKey)
      mockTransport.clear.mockClear()

      // Clear from step 0 — removes all steps for the window
      track.clearEventsAfterStep(0)

      // After pruning, clearing the same window should be a no-op
      // (the windowFrameIndex entry was removed because the Set became empty)
      mockTransport.clear.mockClear()
      track.clearScheduledEventsForWindow(windowKey)
      expect(mockTransport.clear).not.toHaveBeenCalled()
    })
  })

  describe('clearScheduledEventsForWindow', () => {
    it('clears transport events for the specified window via stepFrameIndex', () => {
      const track = useTrack()

      // Schedule events in two different windows
      track.scheduleEvents(
        [makeEvent('0:0:0'), makeEvent('0:1:0')],
        'clip1:0:1'
      )
      // IDs: 100, 101

      track.scheduleEvents([makeEvent('1:0:0')], 'clip1:1:2')
      // ID: 102

      mockTransport.clear.mockClear()

      // Clear only the first window
      track.clearScheduledEventsForWindow('clip1:0:1')

      // Should clear events 100 and 101, but not 102
      expect(mockTransport.clear).toHaveBeenCalledTimes(2)
      expect(mockTransport.clear).toHaveBeenCalledWith(100)
      expect(mockTransport.clear).toHaveBeenCalledWith(101)

      // The second window's events should still be clearable
      mockTransport.clear.mockClear()
      track.clearScheduledEventsForWindow('clip1:1:2')
      expect(mockTransport.clear).toHaveBeenCalledTimes(1)
      expect(mockTransport.clear).toHaveBeenCalledWith(102)
    })

    it('is a no-op for unknown window keys', () => {
      const track = useTrack()

      track.clearScheduledEventsForWindow('nonexistent:0:1')

      expect(mockTransport.clear).not.toHaveBeenCalled()
    })
  })

  describe('scheduleEvents', () => {
    it('populates stepFrameIndex and windowFrameIndex when windowKey is provided', () => {
      const track = useTrack()
      const windowKey = 'clip1:2:3'

      track.scheduleEvents([makeEvent('2:0:0'), makeEvent('2:1:0')], windowKey)
      // IDs: 100, 101

      // Verify indexes are populated by clearing the window and checking transport.clear calls
      track.clearScheduledEventsForWindow(windowKey)

      expect(mockTransport.clear).toHaveBeenCalledWith(100)
      expect(mockTransport.clear).toHaveBeenCalledWith(101)
    })

    it('does not populate indexes when windowKey is omitted', () => {
      const track = useTrack()

      track.scheduleEvents([makeEvent('0:0:0')])
      // ID: 100

      // Clearing any window should not find these events
      mockTransport.clear.mockClear()
      track.clearScheduledEventsForWindow('anything:0:1')
      expect(mockTransport.clear).not.toHaveBeenCalled()

      // But clearScheduledEvents (full clear) should clear them
      track.clearScheduledEvents()
      expect(mockTransport.clear).toHaveBeenCalledWith(100)
    })
  })
})
