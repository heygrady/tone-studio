import { safeRamp } from '@heygrady/tone-core/nodes'
import type { JSX } from '@solidjs/web'
import { omit } from 'solid-js'
import * as Tone from 'tone'
import { AudioContext } from '../context/AudioContext.js'
import { createAudioNode } from '../primitives/createAudioNode.js'
import type { CrossFadeProps } from './utility-props.js'

// Re-export props type for consumers
export type { CrossFadeProps } from './utility-props.js'

/**
 * Fades between two sounds, like the crossfader of a DJ.
 *
 * @example
 * ```tsx
 * const [fade, setFade] = createSignal(0)
 *
 * <CrossFade
 *   fade={fade()}
 *   a={<Player id="intro" url="intro.mp3" />}
 *   b={<Player id="main" url="main.mp3" />}
 * />
 * ```
 */
export function CrossFade(props: CrossFadeProps): JSX.Element {
  // Without the two sounds, because reading them mounts them.
  const settings = omit(props, 'a', 'b')
  const { instance: crossfade } = createAudioNode(settings, {
    factory: (values) => new Tone.CrossFade(values.fade),
    sync: (node, values) => {
      if (values.fade !== undefined) safeRamp(node.fade, values.fade, 0.1)
    },
  })

  return (
    <>
      <AudioContext value={crossfade.a}>{props.a}</AudioContext>
      <AudioContext value={crossfade.b}>{props.b}</AudioContext>
    </>
  )
}
