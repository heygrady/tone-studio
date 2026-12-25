/**
 * ChannelStrip - Headless Mixer Controller
 *
 * ChannelStrip is a headless controller that applies mixer controls
 * (volume, pan, mute, solo) to a Track via the TrackRegistry.
 *
 * Key Design Decisions:
 *
 * 1. **Headless Controller, Not a Container**
 *    ChannelStrip does NOT wrap anything. It sits inside a Track (or operates
 *    remotely) and applies mixer controls to the Track's audio nodes.
 *
 * 2. **Dual Mode Operation**
 *    - Inline Mode: Inside a Track, reads trackId from RoutingContext
 *    - Remote Mode: Outside a Track, uses explicit `id` prop
 *
 * 3. **Registry + Context Pattern**
 *    - TrackRegistry.get(id) → TrackControl for audio node control
 *    - StudioContext for session-level state (solo logic, UI state)
 *
 * 4. **Solo Logic**
 *    When any track is soloed, non-soloed tracks are muted.
 *    This is calculated via StudioState.hasSoloedChannels.
 *
 * Domain: Mixer (The "Control Surface")
 */

import { createAudioEffect, useRouting } from '@heygrady/solid-tone/primitives'
import { audioProbe } from '@heygrady/tone-core/nodes'
import type { JSX } from '@solidjs/web'
import { createEffect, createMemo, For } from 'solid-js'
import { Send } from '../routing/Send.js'
import { useTrackControl } from '../routing/useTrackControl.js'
import { useStudioActions, useStudioState } from './context.js'
import type { ChannelStripProps } from './props.js'

/**
 * ChannelStrip - Headless mixer controller for a Track
 *
 * Controls volume, pan, mute, solo for a Track via TrackRegistry.
 * Can be used in two modes:
 *
 * **Inline Mode** (inside Track):
 * - Reads trackId from RoutingContext
 * - Sends work via useUpstream()
 *
 * **Remote Mode** (outside Track, e.g., Mixer Panel):
 * - Uses explicit `id` prop
 * - Sends work via sourceTrackId lookup in trackNodeRegistry
 *
 * This is a "headless" component - it renders Send components but no visible UI.
 * The actual fader/knob UI can be rendered elsewhere and control the same state
 * via StudioContext.
 *
 * @example Inline Mode (inside Track)
 * ```tsx
 * <Track id="bass">
 *   <DeviceChain>
 *     <Synth />
 *   </DeviceChain>
 *   <ChannelStrip
 *     volume={-6}
 *     pan={0}
 *     sends={{ reverb: -12 }}
 *   />
 * </Track>
 * ```
 *
 * @example Remote Mode (Mixer Panel with sends)
 * ```tsx
 * function MixerPanel() {
 *   const { state } = useStudio()
 *   return (
 *     <For each={state.channelIds}>
 *       {(id) => (
 *         <div class="fader">
 *           <ChannelStrip
 *             id={id}
 *             volume={state.channels[id].volume}
 *             sends={{ reverb: -12 }}
 *           />
 *           <Fader trackId={id} />
 *         </div>
 *       )}
 *     </For>
 *   )
 * }
 * ```
 */
export function ChannelStrip(props: ChannelStripProps): JSX.Element {
  const routing = useRouting()
  const studioState = useStudioState()
  const studioActions = useStudioActions()

  const trackId = createMemo(() => {
    const id = props.id || routing?.trackId
    if (!id) {
      console.warn('ChannelStrip: No ID provided and not inside a Track')
    }
    return id
  })

  createEffect(trackId, (id) => {
    if (!id) return
    studioActions.registerChannel(id)
    return () => studioActions.unregisterChannel(id)
  })
  createEffect(
    () => ({
      id: trackId(),
      settings: {
        ...(props.name !== undefined && { name: props.name }),
        volume: props.volume ?? 0,
        pan: props.pan ?? 0,
        mute: props.mute ?? false,
        solo: props.solo ?? false,
        sends: { ...props.sends },
      },
    }),
    (own) => {
      if (own.id) studioActions.updateChannel(own.id, own.settings)
    }
  )

  const trackControl = createMemo(useTrackControl(() => trackId() ?? ''))
  createAudioEffect(
    () => ({
      id: trackId(),
      // Not there while the track is not mounted
      control: trackControl(),
      pan: props.pan ?? 0,
      volume: props.volume ?? 0,
      solo: props.solo ?? false,
      // A soloed track always plays, and it mutes the ones that are not.
      mute: props.solo
        ? false
        : studioState.hasSoloedChannels || (props.mute ?? false),
    }),
    ({ id, control, pan, volume, solo, mute }) => {
      if (!control) return
      const t0 = performance.now()
      // `safeMute` also sets the volume. It cancels what is planned before it
      // starts a ramp, so a `setVolume` here would be lost.
      control.setPan(pan)
      control.safeMute(mute, volume)
      control.setSolo(solo)
      const dt = performance.now() - t0
      audioProbe.onSync?.(dt)
      if (dt > 5) {
        console.warn(
          `[audioSync] ChannelStrip id=${id} took ${dt.toFixed(0)}ms`
        )
      }
    }
  )

  // Goes over the bus IDs, so that a Send stays when only its level changes.
  // Outside a Track, a Send has to be told which one to tap from.
  return (
    <For each={Object.keys(props.sends ?? {})}>
      {(busId) => (
        <Send
          sourceTrackId={routing ? undefined : trackId()}
          to={busId}
          level={props.sends?.[busId] ?? 0}
        />
      )}
    </For>
  )
}
