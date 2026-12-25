/**
 * Track - The Mixer Strip
 *
 * Wraps a Tone.Channel and provides:
 * - Volume, Pan, Mute, Solo controls
 * - RoutingContext for child instruments (hierarchical mixing)
 * - TrackControl registration with TrackRegistry
 *
 * In Ableton terms, this is the vertical lane in Session View.
 *
 * Key architectural decision: Track provides RoutingContext with
 * trackId, inputNode, and outputNode. This enables:
 * - Child instruments to connect to the track's inputNode (start of chain)
 * - DeviceChain's last effect to connect to outputNode (end of chain)
 * - Child components to discover their parent track ID (for registry operations)
 * - ChannelStrip to apply mixer controls to the track's channel
 *
 * Signal flow:
 * [children] → inputGain → channel → [parent]
 *                 ↑            ↑
 *           (inputNode)   (outputNode)
 *
 * The inputNode/outputNode distinction supports the "Chain" metaphor:
 * - inputNode: Where DeviceChain connects its first effect (pre-fader)
 * - outputNode: Where DeviceChain connects its last effect (to fader)
 */

import {
  AudioContext,
  createAudioEffect,
  createAudioNode,
  RoutingContext,
} from '@heygrady/solid-tone/primitives'
import { disposeNode, safeMute } from '@heygrady/tone-core/nodes'
import type { ParentComponent } from 'solid-js'
import { onCleanup, untrack } from 'solid-js'
import * as Tone from 'tone'
import type { TrackProps } from './props.js'
import { registerTrackNode, unregisterTrackNode } from './routingRegistry.js'
import { syncChannel } from './syncChannel.js'
import { type TrackControl, TrackRegistry } from './TrackRegistry.js'

/**
 * Track component - the primary container for instruments in the audio graph.
 *
 * Track provides RoutingContext to children, enabling:
 * - Automatic audio connection (children → track's inputNode → channel)
 * - Track ID discovery (for registry operations, ChannelStrip)
 *
 * @example
 * ```tsx
 * <Track id="lead-track" volume={-3} pan={-0.5}>
 *   <Synth id="lead" />
 * </Track>
 * ```
 *
 * @example
 * ```tsx
 * // Full track with Brain/Body/Mixer pattern
 * <Track id="bass-track">
 *   <Sequencer>
 *     <Clip>
 *       <BassGenerator />  {/* User-provided component using useClip().emit *\/}
 *     </Clip>
 *   </Sequencer>
 *   <DeviceChain>
 *     <Synth id="bass" />
 *     <Filter frequency={800} />
 *   </DeviceChain>
 *   <ChannelStrip volume={-6} sends={{ reverb: -12 }} />
 * </Track>
 * ```
 */
export const Track: ParentComponent<TrackProps> = (props) => {
  // A track keeps the ID it was mounted with.
  const id = untrack(() => props.id)

  // The "jack on the wall" at the start of the track
  const inputGain = new Tone.Gain(1)
  onCleanup(() => disposeNode(inputGain))
  const { instance: channel } = createAudioNode(props, {
    factory: () => new Tone.Channel(),
    sync: syncChannel,
  })
  inputGain.connect(channel)

  const control: TrackControl = {
    setVolume: (db) => {
      channel.volume.value = db
    },
    setPan: (pan) => {
      channel.pan.value = pan
    },
    setMute: (muted) => {
      channel.mute = muted
    },
    setSolo: (solo) => {
      channel.solo = solo
    },
    safeMute: (muted, targetVolume) => {
      safeMute(channel, muted, targetVolume)
    },
    dispose: () => {
      channel.dispose()
    },
  }
  createAudioEffect(
    () => undefined,
    () => {
      TrackRegistry.register(id, control)
      return () => TrackRegistry.unregister(id)
    }
  )

  // Lets a Send outside this track tap from it. Every component mounts before
  // the effects run, so a Send finds the track wherever it is in the tree.
  registerTrackNode(id, { node: channel, preFaderNode: inputGain })
  onCleanup(() => unregisterTrackNode(id))

  // Children connect to `inputGain`. Without it they would skip the track's
  // volume, pan and mute, and go to the master.
  return (
    <RoutingContext
      value={{ trackId: id, inputNode: inputGain, outputNode: channel }}
    >
      <AudioContext value={inputGain}>{props.children}</AudioContext>
    </RoutingContext>
  )
}
