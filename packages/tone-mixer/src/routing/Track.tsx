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
 * A strip of the mixer: volume, pan, mute and solo for everything inside it.
 *
 * ```
 * children → input → channel → the component around the track
 *              ↑         ↑
 *         pre-fader   post-fader sends
 * ```
 *
 * An effect goes around the instrument, not beside it:
 *
 * @example
 * ```tsx
 * <Track id="bass" volume={-6}>
 *   <Filter frequency={800}>
 *     <Synth id="bass-synth" />
 *   </Filter>
 *   <ChannelStrip sends={{ reverb: -12 }} />
 * </Track>
 * ```
 */
export const Track: ParentComponent<TrackProps> = (props) => {
  // A track keeps the ID it was mounted with.
  const id = untrack(() => props.id)

  // Where the children connect, and where a pre-fader send taps from
  const inputGain = new Tone.Gain(1)
  onCleanup(() => disposeNode(inputGain))
  const { instance: channel } = createAudioNode(props, {
    // One channel is the default, and makes stereo sounds mono.
    factory: () => new Tone.Channel({ channelCount: 2 }),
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

  return (
    <RoutingContext value={{ trackId: id }}>
      <AudioContext value={inputGain}>{props.children}</AudioContext>
    </RoutingContext>
  )
}
