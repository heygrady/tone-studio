/**
 * Limiter - Peak Limiting
 *
 * Turns the level down when it passes the threshold. It takes a few
 * milliseconds to react, so sudden sounds can still get past it. Put it
 * inside `Ceiling` on the master output to prevent clipping.
 *
 * Note: Limiter has no wet/dry mix - it's always 100% wet.
 */

import { safeRamp } from '@heygrady/tone-core/nodes'
import type { JSX } from '@solidjs/web'
import * as Tone from 'tone'
import { createAudioNode } from '../primitives/createAudioNode.js'
import type { LimiterProps } from './utility-props.js'

// Re-export props type for consumers
export type { LimiterProps } from './utility-props.js'

/**
 * Limiter effect for peak limiting.
 *
 * @example
 * ```tsx
 * // Master bus protection (RECOMMENDED)
 * <Destination>
 *   <Limiter threshold={-3}>
 *     <Bus id="master" />
 *   </Limiter>
 * </Destination>
 *
 * // Individual track limiting
 * <Limiter threshold={-6}>
 *   <Synth id="aggressive-lead" />
 * </Limiter>
 * ```
 */
export function Limiter(props: LimiterProps): JSX.Element {
  const { Provider } = createAudioNode(props, {
    factory: (values) => {
      const options: Partial<Tone.LimiterOptions> = {}

      if (values.threshold !== undefined) {
        options.threshold = values.threshold
      }

      return new Tone.Limiter(options)
    },
    sync: (node, values) => {
      if (values.threshold !== undefined) {
        safeRamp(node.threshold, values.threshold, 0.1)
      }
      // Note: Limiter has no wet parameter - always 100% wet
    },
  })

  return <Provider>{props.children}</Provider>
}
