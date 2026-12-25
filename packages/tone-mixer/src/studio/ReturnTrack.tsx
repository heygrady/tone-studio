/**
 * ReturnTrack - Shared Effects Bus with Studio Integration
 *
 * ReturnTrack wraps Bus with StudioContext registration, enabling:
 * - Send/return routing (via Bus)
 * - Mixer state tracking (via StudioContext)
 * - "Solo Safe" behavior (doesn't mute when other tracks solo)
 *
 * Key Design Decisions:
 *
 * 1. **Wraps Bus, Not Track**
 *    Bus provides audio routing; ReturnTrack adds studio integration.
 *    No RoutingContext is provided - effects use AudioContext fallback.
 *
 * 2. **Dual Registration**
 *    - Bus registers audio node in the routing registry (for Send lookup)
 *    - ReturnTrack registers state in StudioContext (for UI/persistence)
 *
 * 3. **Solo Safe**
 *    Return tracks don't mute when other tracks solo. This is standard
 *    DAW behavior - you still hear reverb when soloing a vocal.
 *
 * Domain: Mixer (wraps Routing Domain's Bus)
 */

import type { JSX } from '@solidjs/web'
import { createEffect } from 'solid-js'
import { Bus } from '../routing/Bus.js'
import { useStudioActions } from './context.js'
import type { ReturnTrackProps } from './props.js'

/**
 * ReturnTrack - A shared effects bus for send/return routing
 *
 * Return tracks receive audio from ChannelStrip sends and apply
 * shared effects (reverb, delay, etc.). They're configured for
 * wet-only operation - effects should use wet={1.0} since the
 * Send already controls the wet/dry balance.
 *
 * **Context Note:** DeviceChain inside ReturnTrack will have
 * `trackId: null` since Bus doesn't provide RoutingContext.
 * Effects connect via AudioContext fallback, which is correct.
 *
 * @example
 * ```tsx
 * <Studio>
 *   {/* Return tracks - shared effects buses *\/}
 *   <ReturnTrack id="reverb" name="Hall Reverb">
 *     <DeviceChain>
 *       <Reverb decay={2.5} wet={1.0} />
 *     </DeviceChain>
 *   </ReturnTrack>
 *
 *   <ReturnTrack id="delay" name="Ping Pong">
 *     <DeviceChain>
 *       <PingPongDelay delayTime="8n" wet={1.0} />
 *     </DeviceChain>
 *   </ReturnTrack>
 *
 *   {/* Tracks send to return tracks via ChannelStrip *\/}
 *   <Track id="synth">
 *     <DeviceChain>
 *       <Synth />
 *     </DeviceChain>
 *     <ChannelStrip volume={-6} sends={{ reverb: -12, delay: -18 }} />
 *   </Track>
 * </Studio>
 * ```
 */
export function ReturnTrack(props: ReturnTrackProps): JSX.Element {
  const studioActions = useStudioActions()

  createEffect(
    () => props.id,
    (id) => {
      studioActions.registerReturnTrack(id)
      return () => studioActions.unregisterReturnTrack(id)
    }
  )
  const settings = () => ({
    name: props.name ?? props.id,
    volume: props.volume ?? 0,
    mute: props.mute ?? false,
    solo: props.solo ?? false,
  })
  createEffect(
    () => ({ id: props.id, settings: settings() }),
    (own) => studioActions.updateReturnTrack(own.id, own.settings)
  )

  // "Solo safe", as in other DAWs: a return track ignores the solo of other
  // tracks, so the reverb still plays when you solo one of them.
  return (
    <Bus id={props.id} {...settings()}>
      {props.children}
    </Bus>
  )
}
