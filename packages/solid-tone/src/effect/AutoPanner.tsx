/**
 * AutoPanner - Automatic Stereo Panning Effect
 *
 * LFO-driven stereo panning creates the classic "helicopter" effect
 * or subtle stereo movement. Uses an internal LFO to modulate pan
 * position.
 *
 * Note: AutoPanner has an internal LFO that must be started.
 */

import { safeRamp } from '@heygrady/tone-core/nodes'
import type { JSX } from '@solidjs/web'
import { onCleanup } from 'solid-js'
import * as Tone from 'tone'
import { createAudioNode } from '../primitives/createAudioNode.js'
import type { AutoPannerProps } from './modulation-props.js'

// Re-export props type for consumers
export type { AutoPannerProps } from './modulation-props.js'

/**
 * AutoPanner effect for automatic stereo panning.
 *
 * @example
 * ```tsx
 * // Classic helicopter effect
 * <AutoPanner frequency={1} depth={1} type="sine" wet={1}>
 *   <Synth id="pad" />
 * </AutoPanner>
 *
 * // Rhythmic panning
 * <AutoPanner frequency="8n" depth={0.8} type="triangle" wet={0.5}>
 *   <Synth id="lead" />
 * </AutoPanner>
 * ```
 */
export function AutoPanner(props: AutoPannerProps): JSX.Element {
  const { instance, Provider } = createAudioNode(props, {
    factory: (values) => {
      // Build options with only defined properties
      const options: Partial<Tone.AutoPannerOptions> = {}

      if (values.frequency !== undefined) {
        options.frequency = values.frequency
      }
      if (values.type !== undefined) {
        options.type = values.type
      }
      if (values.depth !== undefined) {
        options.depth = values.depth
      }

      const autoPanner = new Tone.AutoPanner(options)
      // Start the internal LFO
      autoPanner.start()

      return autoPanner
    },
    sync: (node, values) => {
      if (values.wet !== undefined) {
        safeRamp(node.wet, values.wet, 0.1)
      }

      if (values.frequency !== undefined) {
        safeRamp(node.frequency, values.frequency, 0.1)
      }

      if (values.type !== undefined) {
        node.type = values.type
      }

      if (values.depth !== undefined) {
        safeRamp(node.depth, values.depth, 0.1)
      }
    },
  })

  // Stop the LFO on cleanup
  onCleanup(() => {
    instance.stop()
  })

  return <Provider>{props.children}</Provider>
}
