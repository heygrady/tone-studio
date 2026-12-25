import { createCeiling } from '@heygrady/tone-core/nodes'
import type { JSX } from '@solidjs/web'
import { createAudioNode } from '../primitives/createAudioNode.js'

export interface CeilingProps {
  /** Loudest level that can leave, in dBFS. Read once, on mount. Default -1. */
  level?: number
  children?: JSX.Element
}

/**
 * A hard upper bound on level, for the last step before the speakers.
 *
 * `Limiter` needs a few milliseconds to react, so sudden sounds get past it and
 * clip. This rounds those peaks off instead.
 */
export function Ceiling(props: CeilingProps): JSX.Element {
  const { Provider } = createAudioNode(props, {
    factory: (values) => createCeiling(values.level),
  })

  return <Provider>{props.children}</Provider>
}
