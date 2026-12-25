/**
 * AutoFilter - Rhythmic Sweeping Filter Effect
 *
 * LFO-driven filter sweep for wah-wah effects, dubstep wobbles,
 * and rhythmic filtering. Uses an internal LFO to modulate filter
 * cutoff frequency.
 *
 * Note: AutoFilter has an internal LFO that must be started.
 */

import { safeRamp } from '@heygrady/tone-core/nodes'
import type { JSX } from '@solidjs/web'
import { onCleanup } from 'solid-js'
import * as Tone from 'tone'
import { createAudioNode } from '../primitives/createAudioNode.js'
import type { AutoFilterProps } from './modulation-props.js'

// Re-export props type for consumers
export type { AutoFilterProps } from './modulation-props.js'

/**
 * AutoFilter effect for rhythmic sweeping filter.
 *
 * @example
 * ```tsx
 * // Dubstep wobble
 * <AutoFilter
 *   frequency="16n"
 *   baseFrequency={100}
 *   octaves={4}
 *   type="square"
 *   wet={1}
 * >
 *   <Synth id="bass" />
 * </AutoFilter>
 *
 * // Smooth sweep
 * <AutoFilter
 *   frequency="2n"
 *   baseFrequency={200}
 *   octaves={3}
 *   type="sine"
 *   wet={0.8}
 * >
 *   <Synth id="pad" />
 * </AutoFilter>
 * ```
 */
export function AutoFilter(props: AutoFilterProps): JSX.Element {
  const { instance, Provider } = createAudioNode(props, {
    factory: (values) => {
      // Build options with only defined properties
      const options: Partial<Tone.AutoFilterOptions> = {}

      if (values.frequency !== undefined) {
        options.frequency = values.frequency
      }
      if (values.type !== undefined) {
        options.type = values.type
      }
      if (values.depth !== undefined) {
        options.depth = values.depth
      }
      if (values.baseFrequency !== undefined) {
        options.baseFrequency = values.baseFrequency
      }
      if (values.octaves !== undefined) {
        options.octaves = values.octaves
      }
      const filterOpts = values.filter
      type AutoFilterFilterOptions = Tone.AutoFilterOptions['filter']
      let filterOptions: Partial<AutoFilterFilterOptions> | undefined
      if (filterOpts) {
        filterOptions = {}
        options.filter = filterOptions as AutoFilterFilterOptions
        if (filterOpts.type !== undefined) {
          filterOptions.type = filterOpts.type
        }
        // rolloff is constructor-only (rebuilds filter chain)
        if (filterOpts.rolloff !== undefined) {
          filterOptions.rolloff = filterOpts.rolloff
        }
        if (filterOpts.Q !== undefined) {
          filterOptions.Q = filterOpts.Q
        }
      }

      const autoFilter = new Tone.AutoFilter(options)
      // Start the internal LFO
      autoFilter.start()

      return autoFilter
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

      if (values.baseFrequency !== undefined) {
        node.baseFrequency = values.baseFrequency
      }

      if (values.octaves !== undefined) {
        node.octaves = values.octaves
      }

      if (values.filter) {
        if (values.filter.type !== undefined) {
          node.filter.type = values.filter.type
        }
        if (values.filter.Q !== undefined) {
          safeRamp(node.filter.Q, values.filter.Q, 0.1)
        }
        // Note: rolloff is constructor-only and not updated reactively
      }
    },
  })

  // Stop the LFO on cleanup
  onCleanup(() => {
    instance.stop()
  })

  return <Provider>{props.children}</Provider>
}
