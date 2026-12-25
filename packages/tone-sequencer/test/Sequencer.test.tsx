/**
 * Sequencer Component Tests
 *
 * Verifies dispatch dedup behavior, invalidate's explicit transport cleanup,
 * and invalidateImmediate's bar-level event clearing.
 * Mocks useTransport and useTrack to isolate Sequencer logic from Tone.js/DOM.
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test'

// ── Mocks ────────────────────────────────────────────────────────────────────

const mockTrack = vi.hoisted(() => ({
  scheduleEvents: vi.fn(),
  clearScheduledEvents: vi.fn(),
  clearScheduledEventsForWindow: vi.fn(),
  clearEventsForWindow: vi.fn(),
  clearEventsAfterStep: vi.fn(),
}))

const mockTransportState = vi.hoisted(() => ({
  state: 'stopped' as string,
  currentBar: 0,
  position: '0:0:0',
}))

vi.mock('../src/transport/TransportContext.js', () => ({
  useTransport: () => ({
    state: () => mockTransportState.state,
    currentBar: () => mockTransportState.currentBar,
    getPosition: () => mockTransportState.position,
    transport: {
      scheduleRepeat: vi.fn(() => 999),
      clear: vi.fn(),
    },
  }),
}))

vi.mock('../src/useTrack.js', () => ({
  useTrack: () => mockTrack,
}))

vi.mock('../src/profiling/cascadeProfiler.js', () => ({
  _cascade: {
    seekEffectTime: 0,
    seekEffectCount: 0,
  },
}))

import { mount } from '../../../test/mount.ts'
import { useSequencer } from '../src/hooks.js'
// Import after mocks
import { Sequencer } from '../src/Sequencer.js'

// ── Helpers ──────────────────────────────────────────────────────────────────

function makeEvent(pitch: number) {
  return { pitch, time: '0:0:0', duration: '0:1:0', velocity: 0.8 }
}

/** Mounts a Sequencer, waits until it has settled, and returns its context */
async function setupSequencer() {
  let context: ReturnType<typeof useSequencer> | undefined
  const Capture = () => {
    context = useSequencer()
    return null
  }
  unmount = mount(() => (
    <Sequencer>
      <Capture />
    </Sequencer>
  ))
  await new Promise((resolve) => setTimeout(resolve, 10))
  if (!context) throw new Error('The sequencer did not mount')
  return context
}
let unmount = () => {}

// ── Tests ────────────────────────────────────────────────────────────────────

describe('Sequencer', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockTransportState.state = 'stopped'
    mockTransportState.currentBar = 0
  })
  afterEach(() => unmount())

  describe('dispatch with replaceWindow', () => {
    it('allows re-dispatch of an already-scheduled window when replaceWindow is true', async () => {
      const sequencer = await setupSequencer()

      const events = [makeEvent(60)]
      const windowKey = 'clip1:0:1'

      // First dispatch to populate the dedup cache
      sequencer.dispatch(events, windowKey)
      vi.clearAllMocks()

      // Replace the same window
      sequencer.dispatch(events, windowKey, { replaceWindow: true })

      expect(mockTrack.clearScheduledEventsForWindow).toHaveBeenCalledWith(
        windowKey
      )
      expect(mockTrack.scheduleEvents).toHaveBeenCalledWith(events, windowKey)
    })
  })

  describe('invalidateImmediate', () => {
    it('returns early when transport is not started', async () => {
      mockTransportState.state = 'stopped'

      const sequencer = await setupSequencer()

      sequencer.invalidateImmediate()

      expect(mockTrack.clearEventsAfterStep).not.toHaveBeenCalled()
    })

    it('clears scheduled events from the bar start (not current position)', async () => {
      mockTransportState.state = 'started'
      mockTransportState.currentBar = 2
      // Position 2:1:0 → but bar start = 2*16 = 32
      mockTransportState.position = '2:1:0'

      const sequencer = await setupSequencer()

      sequencer.invalidateImmediate()

      // Clears from bar start (step 32), NOT current position (step 36).
      // This ensures stale events before the current position in a looping
      // transport are also cleared and replaced with fresh data.
      expect(mockTrack.clearEventsAfterStep).toHaveBeenCalledWith(32)
    })

    it('clears dedup cache entries for current+ bars so re-dispatch succeeds', async () => {
      mockTransportState.state = 'started'
      mockTransportState.currentBar = 3
      mockTransportState.position = '3:0:0'

      const sequencer = await setupSequencer()

      // Pre-populate dedup cache with future windows
      sequencer.dispatch([makeEvent(60)], 'clip1:3:4')
      sequencer.dispatch([makeEvent(64)], 'clip1:4:5')
      vi.clearAllMocks()

      sequencer.invalidateImmediate()
      vi.clearAllMocks()

      sequencer.dispatch([makeEvent(60)], 'clip1:3:4')
      expect(mockTrack.scheduleEvents).toHaveBeenCalledWith(
        [makeEvent(60)],
        'clip1:3:4'
      )
    })
  })

  describe('invalidate', () => {
    it('preserves the current bar and clears only future windows', async () => {
      // Simulate started state so sequencer.invalidate() runs
      mockTransportState.state = 'started'
      mockTransportState.currentBar = 0

      const sequencer = await setupSequencer()

      // Dispatch two windows: bar 0 (current) and bar 1 (future)
      sequencer.dispatch([makeEvent(60)], 'clip1:0:1')
      sequencer.dispatch([makeEvent(64)], 'clip1:1:2')
      vi.clearAllMocks()

      // Invalidate should clear only future windows (barStart > currentBar 0)
      sequencer.invalidate()

      // The future window (clip1:1:2, barStart=1) should be explicitly cleared
      expect(mockTrack.clearEventsForWindow).toHaveBeenCalledWith('clip1:1:2')
      // The current window (clip1:0:1, barStart=0) should NOT be cleared
      expect(mockTrack.clearEventsForWindow).not.toHaveBeenCalledWith(
        'clip1:0:1'
      )
    })
  })
})
