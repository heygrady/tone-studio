import { SafeOutputNode } from '@heygrady/tone-core/nodes'
import type { ParentComponent } from 'solid-js'
import { createAudioNode } from '../primitives/createAudioNode.js'

/** Levels that cannot clip, and a mute that cannot click. */
export const SafeOutput: ParentComponent<{ muted?: boolean }> = (props) => {
  const { Provider } = createAudioNode(props, {
    factory: () => new SafeOutputNode(),
    sync: (node, values) => node.setMuted(values.muted ?? false),
  })

  return <Provider>{props.children}</Provider>
}
