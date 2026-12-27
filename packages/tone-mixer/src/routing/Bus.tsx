/**
 * Bus - Named Audio Routing Point
 *
 * A Bus is a channel strip that registers itself by ID, allowing
 * Send components to route audio to it from anywhere in the tree.
 *
 * Signal flow:
 * ```
 * [children] → preFaderGain → channel → [parent]
 *                   ↓            ↓
 *            (pre-fader)   (post-fader)
 * ```
 *
 * Note: Bus uses AudioContext to provide output to children, NOT RoutingContext.
 * RoutingContext is reserved for Track (provides trackId + output).
 * Bus is a routing point - it doesn't create track associations.
 */

import {
  AudioContext,
  createAudioEffect,
  useConnect,
  useUpstream,
} from '@heygrady/solid-tone/primitives'
import { audioProbe, disposeNode } from '@heygrady/tone-core/nodes'
import type { JSX } from '@solidjs/web'
import { omit, onCleanup, untrack } from 'solid-js'
import * as Tone from 'tone'
import type { BusProps } from './props.js'
import { registerBus, unregisterBus } from './routingRegistry.js'
import { syncChannel } from './syncChannel.js'

/**
 * Named audio routing point.
 *
 * Bus creates a channel strip (volume/pan/mute) that registers itself
 * by ID. Send components can then route audio to this Bus from anywhere
 * in the component tree, enabling cross-branch routing like effect sends.
 *
 * @example
 * ```tsx
 * // Create a reverb bus. The effect goes around it: the sends arrive in the bus.
 * <Reverb decay={2.5} wet={1}>
 *   <Bus id="reverb-bus" volume={-6} />
 * </Reverb>
 *
 * // In another part of the tree, send to the reverb bus
 * <Synth id="lead">
 *   <Send to="reverb-bus" level={-12} />
 * </Synth>
 * ```
 *
 * @example
 * ```tsx
 * // Drum submix bus
 * <Compressor threshold={-12} ratio={4}>
 *   <Bus id="drums" volume={-3} pan={0}>
 *     <Player id="kick" url="kick.wav" />
 *     <Player id="snare" url="snare.wav" />
 *   </Bus>
 * </Compressor>
 * ```
 */
export function Bus(props: BusProps): JSX.Element {
  // A bus keeps the ID it was mounted with.
  const id = untrack(() => props.id)

  const preFaderGain = new Tone.Gain(1)
  // One channel is the default, and makes stereo sounds mono.
  const channel = new Tone.Channel({ channelCount: 2 })
  onCleanup(() => {
    disposeNode(preFaderGain)
    disposeNode(channel)
  })
  preFaderGain.connect(channel)
  useConnect(channel, useUpstream())

  const settings = omit(props, 'children')
  createAudioEffect(
    () => ({ ...settings }),
    (values) => {
      const t0 = performance.now()
      syncChannel(channel, values)
      const dt = performance.now() - t0
      audioProbe.onSync?.(dt)
      if (dt > 5) {
        console.warn(`[audioSync] Bus id=${id} took ${dt.toFixed(0)}ms`)
      }
    }
  )

  // Sends connect to the start of the bus. Every component mounts before the
  // effects run, so a Send finds the bus wherever it is in the tree.
  registerBus(id, { node: preFaderGain, preFaderNode: preFaderGain })
  onCleanup(() => unregisterBus(id))

  return <AudioContext value={preFaderGain}>{props.children}</AudioContext>
}
