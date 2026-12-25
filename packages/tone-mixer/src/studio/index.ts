/**
 * Mixer state.
 *
 * - Studio: Root container wrapping AudioRoot and StudioProvider
 * - StudioProvider: Context provider for studio state
 * - useStudio: Access studio state and actions
 * - ChannelStrip: Headless mixer controller for Track
 * - Types: ChannelStripState, ReturnTrackState, StudioState
 *
 * Key distinction from Routing:
 * - Routing: Physical audio infrastructure (Track, Bus, Send)
 * - Studio: Project data and mixer state (volume, pan, mute)
 */

export * from './ChannelStrip.js'
export * from './context.js'
export * from './props.js'
export * from './ReturnTrack.js'
export * from './Studio.js'
export type * from './types.js'
