/**
 * Studio Types - State Layer for the DAW
 *
 * This module defines the "Project Data" types for the Studio.
 * These are distinct from the "Runtime Registry" (TrackRegistry and the routing registry).
 *
 * Key distinction:
 * - Track (Routing Domain) = The physical lane/infrastructure
 * - Channel (Mixer Domain) = The fader positions and mixer state
 *
 * A Track can exist without a Channel (utility routing).
 * A Channel stores the persisted mixer state (volume, pan, mute, solo).
 */

import type { Accessor } from 'solid-js'
import type * as Tone from 'tone'

/**
 * State for a mixer channel strip
 *
 * This is "Project Data" - the fader positions that get saved.
 * Distinct from the AudioNode registry which is runtime-only.
 */
export interface ChannelStripState {
  /** Channel identifier (matches the Track id) */
  id: string
  /** Display name for the channel */
  name?: string
  /** Volume in dB (0 = unity gain) */
  volume: number
  /** Pan position (-1 = left, 0 = center, 1 = right) */
  pan: number
  /** Whether the channel is muted */
  mute: boolean
  /** Whether the channel is soloed */
  solo: boolean
  /** Send levels by bus ID (dB values) */
  sends: Record<string, number>
}

/**
 * State for a return track (aux bus with effects)
 */
export interface ReturnTrackState {
  /** Return track identifier */
  id: string
  /** Display name */
  name: string
  /** Volume in dB */
  volume: number
  /** Whether the return is muted */
  mute: boolean
  /** Whether the return is soloed */
  solo: boolean
}

/**
 * Audio context state for browser autoplay handling
 */
export type AudioContextState = 'suspended' | 'running' | 'closed'

/**
 * Studio-level state
 *
 * This is the "Project File" data - everything needed to restore a session.
 * Runtime audio nodes are managed separately by TrackRegistry and the routing registry.
 */
export interface StudioState {
  // ─────────────────────────────────────────────────────────────
  // Global
  // ─────────────────────────────────────────────────────────────

  /** Master output volume in dB */
  masterVolume: number

  /** Audio context state (for browser autoplay handling) */
  audioContextState: AudioContextState

  // ─────────────────────────────────────────────────────────────
  // Mixer State (Channel Strips)
  // ─────────────────────────────────────────────────────────────

  /** Registered channel IDs (in mixer order) */
  channelIds: string[]

  /** Channel strip states by ID */
  channels: Record<string, ChannelStripState>

  // ─────────────────────────────────────────────────────────────
  // Return Tracks (Aux Buses)
  // ─────────────────────────────────────────────────────────────

  /** Registered return track IDs (in order) */
  returnTrackIds: string[]

  /** Return track states by ID */
  returnTracks: Record<string, ReturnTrackState>

  // ─────────────────────────────────────────────────────────────
  // Solo Logic
  // ─────────────────────────────────────────────────────────────

  /** Solo mode: 'exclusive' (one at a time) or 'additive' (multiple) */
  soloMode: 'exclusive' | 'additive'

  /** Whether any channel is currently soloed (for muting non-soloed channels) */
  hasSoloedChannels: boolean
}

/**
 * Actions for modifying studio state
 */
export interface StudioActions {
  // ─────────────────────────────────────────────────────────────
  // Audio Context (The "Ignition")
  // ─────────────────────────────────────────────────────────────

  /**
   * Start the audio context (browser autoplay unlock)
   * Call this in response to a user gesture (click, tap, keypress)
   */
  startAudio(): Promise<void>

  // ─────────────────────────────────────────────────────────────
  // Channel Strip Actions
  // ─────────────────────────────────────────────────────────────

  /**
   * Register a new channel strip
   * @param id - Channel identifier (should match Track id)
   * @param config - Optional initial state (defaults to unity gain, center pan)
   */
  registerChannel(id: string, config?: Partial<ChannelStripState>): void

  /**
   * Unregister a channel strip
   * @param id - Channel identifier
   */
  unregisterChannel(id: string): void

  /**
   * Update channel strip state
   * @param id - Channel identifier
   * @param updates - Partial state to merge
   */
  updateChannel(id: string, updates: Partial<ChannelStripState>): void

  // ─────────────────────────────────────────────────────────────
  // Return Track Actions
  // ─────────────────────────────────────────────────────────────

  /**
   * Register a new return track
   * @param id - Return track identifier
   * @param config - Optional initial state
   */
  registerReturnTrack(id: string, config?: Partial<ReturnTrackState>): void

  /**
   * Unregister a return track
   * @param id - Return track identifier
   */
  unregisterReturnTrack(id: string): void

  /**
   * Update return track state
   * @param id - Return track identifier
   * @param updates - Partial state to merge
   */
  updateReturnTrack(id: string, updates: Partial<ReturnTrackState>): void

  // ─────────────────────────────────────────────────────────────
  // Global Actions
  // ─────────────────────────────────────────────────────────────

  /** Set master volume in dB */
  setMasterVolume(volume: number): void

  /** Set solo mode */
  setSoloMode(mode: 'exclusive' | 'additive'): void

  // ─────────────────────────────────────────────────────────────
  // Internal Actions (used by Studio component)
  // ─────────────────────────────────────────────────────────────

  /**
   * Set audio context state (called by Studio on statechange)
   * @internal Used by Studio component
   */
  setAudioContextState(state: AudioContextState): void
}

/**
 * Combined context value
 */
export interface StudioContextValue {
  state: StudioState
  actions: StudioActions
  /** The last gain before the speakers. For visualizers, meters and routing. */
  masterNode: Accessor<Tone.Gain | null>
  /** @internal Used by Studio component */
  setMasterNode: (node: Tone.Gain | null) => void
}
