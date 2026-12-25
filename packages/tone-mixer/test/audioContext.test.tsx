import * as Tone from 'tone'
import { describe, expect, test, vi } from 'vite-plus/test'
import { mount } from '../../../test/mount.ts'
import { useStudio } from '../src/studio/context.js'
import { Studio } from '../src/studio/Studio.js'
import type { StudioContextValue } from '../src/studio/types.js'

// Partial mock of Tone.js to avoid Web Audio API issues in Node environment
vi.mock('tone', async (importOriginal) => {
  const actual = await importOriginal<Record<string, unknown>>()
  return {
    ...actual,
    start: vi.fn().mockResolvedValue(undefined),
    getContext: vi.fn(() => ({
      state: 'suspended',
      rawContext: {
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      },
    })),
    dbToGain: vi.fn((db) => 10 ** (db / 20)),
    Gain: class {
      gain = {
        value: 1,
        rampTo: vi.fn(),
        cancelAndHoldAtTime: vi.fn(),
        exponentialRampToValueAtTime: vi.fn(),
        linearRampToValueAtTime: vi.fn(),
        setValueAtTime: vi.fn(),
      }
      connect = vi.fn()
      disconnect = vi.fn()
      dispose = vi.fn()
    },
    Channel: class {
      volume = {
        value: 0,
        rampTo: vi.fn(),
        cancelAndHoldAtTime: vi.fn(),
      }
      pan = {
        value: 0,
        rampTo: vi.fn(),
        cancelAndHoldAtTime: vi.fn(),
      }
      mute = false
      solo = false
      connect = vi.fn()
      disconnect = vi.fn()
      dispose = vi.fn()
    },
  }
})

describe('Audio Context Integration', () => {
  let studio: StudioContextValue | undefined
  const TestComponent = () => {
    studio = useStudio()
    return null
  }

  test('Studio component provides and syncs audio context state', () => {
    const unmount = mount(() => (
      <Studio>
        <TestComponent />
      </Studio>
    ))

    // Mock getContext returns 'suspended'; verify exact state
    expect(studio?.state.audioContextState).toBe('suspended')
    expect(studio?.masterNode()).toBeInstanceOf(Tone.Gain)
    unmount()
  })

  test('Studio handles the ignition switch (startAudio)', async () => {
    const unmount = mount(() => (
      <Studio>
        <TestComponent />
      </Studio>
    ))
    await studio?.actions.startAudio()

    // Verify Tone.start was called
    expect(Tone.start).toHaveBeenCalledOnce()
    unmount()
  })
})
