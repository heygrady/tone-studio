import { createAudioNode } from '@heygrady/solid-tone/primitives'
import { safeRamp } from '@heygrady/tone-core/nodes'
import type { JSX } from '@solidjs/web'
import * as Tone from 'tone'

/** Seconds that a fader takes to get to a new place, so that nothing clicks. */
const GLIDE = 0.05

export interface StripProps {
  /** In dB. Default 0 */
  level?: number | undefined
  /** From -1, left, to 1, right. Default 0 */
  pan?: number | undefined
  /** Default false */
  mute?: boolean | undefined
  children?: JSX.Element
}

/** A fader with pan and mute, in stereo. All strips of the console are one. */
export const createStrip = (props: StripProps) => {
  let lastVolume: number | undefined
  let lastPan: number | undefined
  return createAudioNode(props, {
    // One channel is the default, and makes stereo sounds mono.
    factory: () => new Tone.PanVol({ channelCount: 2 }),
    sync: (node, { level = 0, pan = 0, mute = false }) => {
      const targetVolume = mute ? -Infinity : level
      if (targetVolume !== lastVolume) {
        lastVolume = targetVolume
        safeRamp(node.volume, targetVolume, GLIDE)
      }
      if (pan !== lastPan) {
        lastPan = pan
        safeRamp(node.pan, pan, GLIDE)
      }
    },
  })
}
