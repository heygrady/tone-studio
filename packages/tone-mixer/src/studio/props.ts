/**
 * Studio Props - Shared prop interfaces for Studio components
 */

import type { ParentProps } from 'solid-js'

/**
 * Props for the Studio component
 */
export interface StudioProps extends ParentProps {
  /** Master output volume in dB (default: 0) */
  masterVolume?: number | undefined

  /** Solo mode: 'exclusive' or 'additive' (default: 'exclusive') */
  soloMode?: 'exclusive' | 'additive' | undefined

  /** Called when audio context is ready (running state) */
  onReady?: (() => void) | undefined
}

/**
 * Props for the ChannelStrip component
 *
 * ChannelStrip is a headless mixer controller that can operate in two modes:
 *
 * **Inline Mode** (inside Track):
 * - Omit the `id` prop
 * - Reads trackId from RoutingContext
 * - Sends work via useUpstream()
 *
 * **Remote Mode** (outside Track, e.g., Mixer Panel):
 * - Provide explicit `id` prop
 * - Controls a specific track by ID
 * - Sends are ignored (no parent audio context)
 */
export interface ChannelStripProps {
  /**
   * Target Track ID.
   * - If provided: Control that specific track (Remote Mode)
   * - If omitted: Read trackId from RoutingContext (Inline Mode)
   */
  id?: string

  /** Display name for the track (optional, for UI) */
  name?: string

  /** Output volume in dB (default: 0) */
  volume?: number

  /** Pan position from -1 (left) to 1 (right) (default: 0) */
  pan?: number

  /** Mute the track (default: false) */
  mute?: boolean

  /** Solo the track (default: false) */
  solo?: boolean

  /**
   * Send levels to buses: { busId: levelInDb }
   * NOTE: Sends only work in Inline Mode (inside Track).
   * In Remote Mode, sends are ignored.
   */
  sends?: Record<string, number>
}

/**
 * Props for the ReturnTrack component
 *
 * ReturnTrack is a shared effects bus for send/return routing.
 * The `id` serves as both the track identifier and the bus ID
 * that ChannelStrips use in their `sends` prop.
 *
 * **Solo Safe Behavior:**
 * Return tracks don't mute when other tracks solo. This is standard
 * DAW behavior - you still hear reverb when soloing a vocal.
 *
 * **Context Note:**
 * DeviceChain inside ReturnTrack will have `trackId: null` since
 * Bus doesn't provide RoutingContext. Effects connect via AudioContext
 * fallback, which is correct behavior.
 */
export interface ReturnTrackProps extends ParentProps {
  /** Unique identifier (used as bus ID for sends) */
  id: string

  /** Display name for the return track */
  name?: string

  /** Output volume in dB (default: 0) */
  volume?: number

  /** Mute the return track (default: false) */
  mute?: boolean

  /**
   * Solo the return track (default: false)
   * Note: ReturnTracks are "Solo Safe" - they don't mute when other tracks solo
   */
  solo?: boolean
}
