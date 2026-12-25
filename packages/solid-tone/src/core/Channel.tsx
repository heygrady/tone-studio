/**
 * Channel - Stereo Channel Strip
 *
 * A channel strip with volume, pan, mute, and solo.
 * Uses createAudioNode for lifecycle management.
 */

import { safeRamp } from '@heygrady/tone-core/nodes'
import type { JSX } from '@solidjs/web'
import * as Tone from 'tone'
import type { AudioRange, Decibels } from 'tone/build/esm/core/type/Units.js'
import { createAudioNode } from '../primitives/createAudioNode.js'

export interface ChannelProps {
  /** Unique identifier for this channel */
  id?: string
  /** Volume in decibels */
  volume?: Decibels
  /** Pan position (-1 to 1) */
  pan?: AudioRange
  /** Mute the channel */
  mute?: boolean
  /** Solo this channel */
  solo?: boolean
  children?: JSX.Element
}

/**
 * Stereo channel strip with volume and pan.
 *
 * @example
 * ```tsx
 * <Channel id="master" volume={-6} pan={0}>
 *   <Synth id="lead" />
 * </Channel>
 * ```
 */
export function Channel(props: ChannelProps): JSX.Element {
  const { Provider } = createAudioNode(props, {
    factory: () => new Tone.Channel(),
    sync: (node, values) => {
      // Use safeRamp for smooth volume/pan transitions
      if (values.volume !== undefined) {
        safeRamp(node.volume, values.volume, 0.1)
      }
      if (values.pan !== undefined) {
        safeRamp(node.pan, values.pan, 0.1)
      }
      if (values.mute !== undefined) {
        node.mute = values.mute
      }
      if (values.solo !== undefined) {
        node.solo = values.solo
      }
    },
  })

  return <Provider>{props.children}</Provider>
}
