import { untrack } from 'solid-js'
import { describe, expect, it, vi } from 'vite-plus/test'
import { mount } from '../../../../test/mount.ts'
import {
  TransportProvider,
  useTransport,
} from '../../src/transport/TransportContext.js'

// Mock Tone
vi.mock('tone', () => {
  return {
    getTransport: vi.fn(() => ({
      // Intentional partial mock - missing bpm.value to test safety
      state: 'stopped',
      on: vi.fn(),
      off: vi.fn(),
    })),
    // Needed for DEFAULT_TIME_SIGNATURE logic if any
    DEFAULT_TIME_SIGNATURE: { numerator: 4, denominator: 4 },
    // tone-core extends it when it loads
    MembraneSynth: class {},
  }
})

describe('TransportContext Safety', () => {
  it('should not throw if transport.bpm is missing during initialization', () => {
    let capturedBpm: number | undefined
    const TestComponent = () => {
      capturedBpm = untrack(useTransport().bpm)
      return null
    }

    const unmount = mount(() => (
      <TransportProvider>
        <TestComponent />
      </TransportProvider>
    ))

    // Should default to 120 as per safety logic
    expect(capturedBpm).toBe(120)
    unmount()
  })
})
