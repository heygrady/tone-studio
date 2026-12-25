/**
 * StudioContext - Session-level state management
 *
 * Provides centralized state for the Studio:
 * - Mixer state (channel volumes, pans, mutes, solos)
 * - Audio context state (for browser autoplay handling)
 *
 * It does not hold the tempo. That is in the transport, in
 * `@heygrady/tone-sequencer`.
 */

import {
  type Accessor,
  createContext,
  createSignal,
  createStore,
  type ParentProps,
  untrack,
  useContext,
} from 'solid-js'
import * as Tone from 'tone'
import type {
  AudioContextState,
  StudioActions,
  StudioContextValue,
  StudioState,
} from './types.js'

export const StudioContext = createContext<StudioContextValue | null>(null)

export interface StudioProviderProps extends ParentProps {
  /** Initial master volume in dB (default: 0) */
  masterVolume?: number | undefined
  /** Solo mode (default: 'exclusive') */
  soloMode?: 'exclusive' | 'additive' | undefined
}

const audioContextState = () => Tone.getContext().state as AudioContextState

const updateSoloState = (s: StudioState) => {
  s.hasSoloedChannels = Object.values(s.channels).some((c) => c.solo)
}

export function StudioProvider(props: StudioProviderProps) {
  // The props are the first values only. The actions change them later.
  const [state, setState] = createStore<StudioState>(
    untrack(() => ({
      masterVolume: props.masterVolume ?? 0,
      audioContextState: audioContextState(),
      channelIds: [],
      channels: {},
      returnTrackIds: [],
      returnTracks: {},
      soloMode: props.soloMode ?? 'exclusive',
      hasSoloedChannels: false,
    }))
  )
  // Not in the store: a store would wrap the node in a proxy, and Web Audio
  // refuses those.
  const [masterNode, setMasterNode] = createSignal<Tone.Gain | null>(null)

  const actions: StudioActions = {
    async startAudio() {
      await Tone.start()
      actions.setAudioContextState(audioContextState())
    },

    registerChannel(id, config) {
      setState((s) => {
        if (!s.channelIds.includes(id)) s.channelIds.push(id)
        s.channels[id] = {
          id,
          volume: 0,
          pan: 0,
          mute: false,
          solo: false,
          sends: {},
          ...config,
        }
        updateSoloState(s)
      })
    },

    unregisterChannel(id) {
      setState((s) => {
        s.channelIds = s.channelIds.filter((other) => other !== id)
        delete s.channels[id]
        updateSoloState(s)
      })
    },

    updateChannel(id, updates) {
      setState((s) => {
        if (s.channels[id]) {
          Object.assign(s.channels[id], updates)
          updateSoloState(s)
        }
      })
    },

    registerReturnTrack(id, config) {
      setState((s) => {
        if (!s.returnTrackIds.includes(id)) s.returnTrackIds.push(id)
        s.returnTracks[id] = {
          id,
          name: id,
          volume: 0,
          mute: false,
          solo: false,
          ...config,
        }
      })
    },

    unregisterReturnTrack(id) {
      setState((s) => {
        s.returnTrackIds = s.returnTrackIds.filter((other) => other !== id)
        delete s.returnTracks[id]
      })
    },

    updateReturnTrack(id, updates) {
      setState((s) => {
        if (s.returnTracks[id]) Object.assign(s.returnTracks[id], updates)
      })
    },

    setMasterVolume(volume) {
      setState((s) => {
        s.masterVolume = volume
      })
    },

    setSoloMode(mode) {
      setState((s) => {
        s.soloMode = mode
      })
    },

    setAudioContextState(next) {
      setState((s) => {
        s.audioContextState = next
      })
    },
  }

  return (
    <StudioContext value={{ state, actions, masterNode, setMasterNode }}>
      {props.children}
    </StudioContext>
  )
}

/**
 * Access the studio context
 * @throws Error if used outside of StudioProvider
 */
export function useStudio(): StudioContextValue {
  const context = useContext(StudioContext)
  if (!context) {
    throw new Error('useStudio must be used within a StudioProvider')
  }
  return context
}

/**
 * Access studio state (read-only)
 */
export function useStudioState(): StudioState {
  return useStudio().state
}

/**
 * Access studio actions
 */
export function useStudioActions(): StudioActions {
  return useStudio().actions
}

/**
 * Check if audio context is running
 * Useful for showing "Click to Start" overlays
 */
export function useAudioReady(): Accessor<boolean> {
  const { state } = useStudio()
  return () => state.audioContextState === 'running'
}
