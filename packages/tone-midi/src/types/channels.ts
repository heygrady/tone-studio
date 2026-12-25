/**
 * MIDI channel types and routing
 *
 * Provides types for MIDI channel management and routing to audio buses.
 */

/**
 * MIDI channel (0-15)
 *
 * MIDI channels are 0-indexed internally (0-15).
 * Often displayed as 1-16 in UI (conversion at presentation layer).
 *
 * Channel 9 (0-indexed) is traditionally reserved for drums in General MIDI.
 *
 * @example
 * ```typescript
 * const channel1 = 0 as MidiChannel  // Displayed as "Channel 1"
 * const drumChannel = 9 as MidiChannel  // Displayed as "Channel 10" (GM drums)
 * ```
 */
export type MidiChannel = number & { readonly __brand: 'MidiChannel' }

/**
 * Channel configuration
 *
 * Defines settings for a MIDI channel including instrument assignment
 * and playback state.
 *
 * @example
 * ```typescript
 * const pianoChannel: ChannelConfig = {
 *   channel: 0 as MidiChannel,
 *   name: 'Piano',
 *   instrument: 'acoustic-grand-piano',
 *   mute: false,
 *   solo: false
 * }
 * ```
 */
export interface ChannelConfig {
  /**
   * MIDI channel number (0-15)
   */
  channel: MidiChannel

  /**
   * Human-readable channel name
   *
   * Optional label for UI display.
   *
   * @example 'Piano', 'Drums', 'Bass'
   */
  name?: string

  /**
   * Instrument name or patch
   *
   * Optional instrument assignment.
   * Format depends on instrument system (GM, custom, etc.)
   *
   * @example 'acoustic-grand-piano', 'electric-bass', 'synth-lead'
   */
  instrument?: string

  /**
   * Mute state
   *
   * When true, channel produces no sound.
   */
  mute?: boolean

  /**
   * Solo state
   *
   * When true, only soloed channels produce sound (mutes others).
   * Solo logic is typically handled by audio-graph.
   */
  solo?: boolean
}

/**
 * Channel routing
 *
 * Maps a MIDI channel to an audio bus for playback.
 * Enables routing different MIDI channels to different buses/effects.
 *
 * @example
 * ```typescript
 * // Route piano channel to main bus
 * const pianoRouting: ChannelRouting = {
 *   channel: 0 as MidiChannel,
 *   busId: 'main'
 * }
 *
 * // Route drums to dedicated drum bus
 * const drumRouting: ChannelRouting = {
 *   channel: 9 as MidiChannel,
 *   busId: 'drums'
 * }
 * ```
 */
export interface ChannelRouting {
  /**
   * MIDI channel number (0-15)
   */
  channel: MidiChannel

  /**
   * Target bus ID
   *
   * References a bus ID from tone-audio-graph.
   * The audio output for this channel will be routed to this bus.
   */
  busId: string
}
