import { createSignal, flush, onSettled, Show } from 'solid-js'
import { afterEach, describe, expect, test, vi } from 'vite-plus/test'
import { mount } from '../../../test/mount.ts'
import { Track } from '../src/routing/Track.js'
import {
  type TrackControl,
  TrackRegistry,
} from '../src/routing/TrackRegistry.js'
import { ChannelStrip } from '../src/studio/ChannelStrip.js'
import { StudioProvider, useStudio } from '../src/studio/context.js'
import { ReturnTrack } from '../src/studio/ReturnTrack.js'
import { Studio } from '../src/studio/Studio.js'
import type { StudioContextValue } from '../src/studio/types.js'

// Partial mock of Tone.js to avoid Web Audio API issues in Node environment
vi.mock('tone', async (importOriginal) => {
  const actual = await importOriginal<Record<string, unknown>>()
  return {
    ...actual,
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

describe('Studio Integration', () => {
  let unmount = () => {}
  afterEach(() => {
    unmount()
    TrackRegistry.clear()
  })

  describe('Core Architecture Integration', () => {
    test('Track registers with TrackRegistry when used inside Studio', () => {
      unmount = mount(() => (
        <Studio>
          <Track id="bass-track" name="Bass" />
        </Studio>
      ))
      expect(TrackRegistry.has('bass-track')).toBe(true)

      unmount()
      expect(TrackRegistry.has('bass-track')).toBe(false)
    })

    test('StudioContext does not store BPM', () => {
      let studioState: object | undefined

      const TestComponent = () => {
        studioState = useStudio().state
        return null
      }
      unmount = mount(() => (
        <Studio>
          <TestComponent />
        </Studio>
      ))

      // Tempo belongs to the transport, in tone-sequencer.
      expect(studioState).toMatchObject({ audioContextState: 'suspended' })
      expect(studioState).not.toHaveProperty('bpm')
    })
  })

  describe('ChannelStrip Audio Sync', () => {
    test('safeMute receives effectiveMute=false and target volume when not muted', () => {
      const mockControl = createMockTrackControl()
      TrackRegistry.register('strip-test', mockControl)

      unmount = mount(() => (
        <Studio>
          <ChannelStrip id="strip-test" volume={-6} mute={false} />
        </Studio>
      ))

      expect(mockControl.safeMute).toHaveBeenLastCalledWith(false, -6)
    })

    test('non-soloed track receives effectiveMute=true when another track is soloed', () => {
      const soloControl = createMockTrackControl()
      const muteControl = createMockTrackControl()
      TrackRegistry.register('solo-track', soloControl)
      TrackRegistry.register('other-track', muteControl)

      unmount = mount(() => (
        <Studio>
          <ChannelStrip id="solo-track" volume={0} solo={true} />
          <ChannelStrip id="other-track" volume={-3} mute={false} />
        </Studio>
      ))

      // The soloed track plays (effectiveMute=false)
      expect(soloControl.safeMute).toHaveBeenLastCalledWith(false, 0)
      // The non-soloed track is force-muted (effectiveMute=true)
      expect(muteControl.safeMute).toHaveBeenLastCalledWith(true, -3)
    })

    test('controls a track that mounts after it', () => {
      const [mounted, setMounted] = createSignal(false)
      unmount = mount(() => (
        <Studio>
          <ChannelStrip id="late" volume={-6} />
          <Show when={mounted()}>
            <LateTrack />
          </Show>
        </Studio>
      ))
      setMounted(true)
      flush()

      expect(lateControl.safeMute).toHaveBeenLastCalledWith(false, -6)
    })
  })

  describe('Mixer state', () => {
    test('follows the props, and forgets what unmounts', () => {
      let studio: StudioContextValue | undefined
      const Capture = () => {
        studio = useStudio()
        return null
      }
      const [volume, setVolume] = createSignal(-6)
      const [mounted, setMounted] = createSignal(true)
      unmount = mount(() => (
        <StudioProvider masterVolume={-1}>
          <Capture />
          <Show when={mounted()}>
            <ChannelStrip id="a" volume={volume()} solo sends={{ hall: -9 }} />
            <ReturnTrack id="hall" name="Hall" volume={-3} />
          </Show>
        </StudioProvider>
      ))
      setVolume(-12)
      flush()

      expect(studio?.state).toMatchObject({
        masterVolume: -1,
        channelIds: ['a'],
        channels: {
          a: { id: 'a', volume: -12, solo: true, sends: { hall: -9 } },
        },
        returnTrackIds: ['hall'],
        returnTracks: { hall: { id: 'hall', name: 'Hall', volume: -3 } },
        hasSoloedChannels: true,
      })

      setMounted(false)
      flush()
      expect(studio?.state).toMatchObject({
        channelIds: [],
        channels: {},
        returnTrackIds: [],
        returnTracks: {},
        hasSoloedChannels: false,
      })
    })
  })
})

const lateControl = createMockTrackControl()
const LateTrack = () => {
  onSettled(() => TrackRegistry.register('late', lateControl))
  return null
}

function createMockTrackControl(): TrackControl {
  return {
    setVolume: vi.fn(),
    setPan: vi.fn(),
    setMute: vi.fn(),
    setSolo: vi.fn(),
    safeMute: vi.fn(),
    dispose: vi.fn(),
  }
}
