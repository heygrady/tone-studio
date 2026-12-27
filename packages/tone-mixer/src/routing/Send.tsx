/**
 * Send - Route Audio to a Bus
 *
 * Sends audio from the parent component to a named Bus.
 * Enables cross-branch routing for effects like reverb sends.
 *
 * Signal flow:
 * ```
 * [source] → sendGain → [target Bus]
 *               ↑
 *           (level control)
 * ```
 *
 * Send supports two modes:
 * - **Inline Mode**: Automatically taps from parent via useUpstream()
 * - **Remote Mode**: Uses sourceTrackId to look up track output node
 */

import {
  connect,
  createAudioEffect,
  useUpstream,
} from '@heygrady/solid-tone/primitives'
import { audioProbe, disposeNode, safeRamp } from '@heygrady/tone-core/nodes'
import type { JSX } from '@solidjs/web'
import { onCleanup } from 'solid-js'
import * as Tone from 'tone'
import type { SendProps } from './props.js'
import { getBus, getTrackNode } from './routingRegistry.js'

/**
 * Route audio to a named Bus.
 *
 * Send creates a parallel audio path from the source component
 * to a registered Bus. This enables effects sends, parallel processing,
 * and other cross-branch routing patterns.
 *
 * **Inline Mode** (default): Used inside an audio component, taps from parent
 * **Remote Mode**: When sourceTrackId is provided, looks up the track's output
 *
 * @example Inline Mode (inside audio component)
 * ```tsx
 * <Destination>
 *   <Reverb decay={2.5} wet={1}>
 *     <Bus id="reverb-bus" />
 *   </Reverb>
 *
 *   <Synth id="lead">
 *     <Send to="reverb-bus" level={-12} />
 *   </Synth>
 * </Destination>
 * ```
 *
 * @example Remote Mode (Mixer Panel / ChannelStrip)
 * ```tsx
 * // Send from a track without being inside it
 * <Send sourceTrackId="bass" to="reverb-bus" level={-12} />
 * ```
 *
 * @example Multiple sends from one source
 * ```tsx
 * <Synth id="pad">
 *   <Send to="reverb-bus" level={-12} />
 *   <Send to="delay-bus" level={-18} />
 * </Synth>
 * ```
 */
export function Send(props: SendProps): JSX.Element {
  const upstreamNode = useUpstream()
  const sendGain = new Tone.Gain()
  onCleanup(() => disposeNode(sendGain))

  // From the track with the given ID (Remote Mode) or from the parent (Inline)
  createAudioEffect(
    () =>
      props.sourceTrackId
        ? { id: props.sourceTrackId, preFader: props.preFader ?? false }
        : null,
    (track) => {
      let source = upstreamNode
      if (track !== null) {
        const entry = getTrackNode(track.id)
        if (!entry) {
          console.warn(`Send: Track "${track.id}" not found. Is it mounted?`)
          return
        }
        source = (track.preFader && entry.preFaderNode) || entry.node
      }
      if (source === null) return
      return connect(source, sendGain)
    }
  )

  // To the bus. Pre-fader or not is about where the send taps from, not about
  // where it goes.
  createAudioEffect(
    () => props.to,
    (busId) => {
      const bus = getBus(busId)
      if (!bus) {
        console.warn(`Send: Bus "${busId}" not found. Is it mounted?`)
        return
      }
      return connect(sendGain, bus.node)
    }
  )

  createAudioEffect(
    () => ({ to: props.to, level: props.level ?? 0 }),
    ({ to, level }) => {
      const t0 = performance.now()
      safeRamp(sendGain.gain, Tone.dbToGain(level), 0.1)
      const dt = performance.now() - t0
      audioProbe.onSync?.(dt)
      if (dt > 5) {
        console.warn(`[audioSync] Send to=${to} took ${dt.toFixed(0)}ms`)
      }
    }
  )

  return null
}
