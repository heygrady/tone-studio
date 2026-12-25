/**
 * Shared prop interfaces for routing components
 *
 * Routing Domain components handle audio signal routing:
 * - Track: Channel strip with volume/pan/mute/solo
 * - Bus: Named routing point for sends
 * - Send: Cross-branch audio routing
 */

import type { JSX } from '@solidjs/web'
import type { AudioRange, Decibels } from 'tone/build/esm/core/type/Units.js'

/**
 * Props for Bus component.
 * A named audio routing point that other components can send to.
 */
export interface BusProps {
  /** Unique identifier for this Bus (required for Send lookup) */
  id: string
  /** Display name for UI purposes */
  name?: string
  /** Volume in decibels */
  volume?: Decibels
  /** Pan position (-1 to 1) */
  pan?: AudioRange
  /** Mute the bus */
  mute?: boolean
  /** Solo this bus */
  solo?: boolean
  /** Children (instruments, effects, or nested routing) */
  children?: JSX.Element
}

/**
 * Props for Send component.
 * Routes audio from parent to a named Bus.
 *
 * Send operates in two modes:
 * - **Inline Mode**: When used inside an audio component (Synth, Track, etc.),
 *   it automatically taps from the parent via useUpstream()
 * - **Remote Mode**: When sourceTrackId is provided, it looks up the track's
 *   output node from the trackNodeRegistry, enabling sends from ChannelStrip
 *   in a Mixer Panel (outside the Track component tree)
 */
export interface SendProps {
  /** Target Bus ID to send audio to */
  to: string
  /** Send level in decibels (default: 0) */
  level?: Decibels | undefined
  /** Use pre-fader routing (bypasses parent volume/mute) */
  preFader?: boolean
  /**
   * Source Track ID for Remote Mode.
   * When provided, Send looks up the track's output node from the registry
   * instead of using useUpstream(). This enables sends to work when
   * ChannelStrip is used outside a Track (e.g., Mixer Panel).
   */
  sourceTrackId?: string | undefined
}

/**
 * Props for Track component.
 * A channel strip.
 */
export interface TrackProps {
  /** Unique identifier for this Track */
  id: string
  /** Track name (display only) */
  name?: string
  /** Volume in decibels */
  volume?: Decibels
  /** Pan position (-1 to 1) */
  pan?: AudioRange
  /** Mute the track */
  mute?: boolean
  /** Solo this track */
  solo?: boolean
  /** Output Bus ID (optional, defaults to parent routing) */
  outputBusId?: string
  /** Children (instruments, effects) */
  children?: JSX.Element
}
