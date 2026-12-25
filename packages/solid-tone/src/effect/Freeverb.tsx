/**
 * Freeverb - Schroeder Reverb
 *
 * Alternative reverb algorithm based on Schroeder/comb filters.
 * Different character from convolution-based Tone.Reverb - simpler,
 * more CPU-efficient, but less realistic room simulation.
 *
 * **Property classification:**
 * - `wet`, `roomSize` — Rampable Signals. Safe for reactive sync via safeRamp.
 * - `dampening` — **Rebuild property.** Setting this triggers internal
 *   LowpassCombFilter reconstruction (~200ms). Constructor-only; never
 *   set reactively. Use an external Filter for dynamic brightness control.
 */

import { safeRamp } from '@heygrady/tone-core/nodes'
import type { JSX } from '@solidjs/web'
import * as Tone from 'tone'
import { createAudioNode } from '../primitives/createAudioNode.js'
import type { FreeverbProps } from './utility-props.js'

// Re-export props type for consumers
export type { FreeverbProps } from './utility-props.js'

/**
 * Freeverb effect for Schroeder reverb.
 *
 * **Important:** `dampening` is constructor-only. It is read once at mount
 * and never updated reactively, because the Tone.js setter rebuilds internal
 * filter state (~200ms per call). To control reverb brightness dynamically,
 * place a `<Filter>` before or after the Freeverb and ramp its frequency.
 *
 * @example
 * ```tsx
 * // Static dampening — set once
 * <Freeverb roomSize={0.9} dampening={3000} wet={0.5}>
 *   <Synth id="pad" />
 * </Freeverb>
 *
 * // Dynamic brightness — use Filter instead of dampening
 * <Filter type="lowpass" frequency={brightness}>
 *   <Freeverb roomSize={0.9} dampening={3000} wet={0.5}>
 *     <Synth id="pad" />
 *   </Freeverb>
 * </Filter>
 * ```
 */
export function Freeverb(props: FreeverbProps): JSX.Element {
  const { Provider } = createAudioNode(props, {
    factory: (values) => {
      const options: Partial<Tone.FreeverbOptions> = {}

      if (values.roomSize !== undefined) {
        options.roomSize = values.roomSize
      }

      // dampening is constructor-only (rebuild property)
      if (values.dampening !== undefined) {
        options.dampening = values.dampening
      }

      return new Tone.Freeverb(options)
    },
    sync: (node, values) => {
      if (values.wet !== undefined) {
        safeRamp(node.wet, values.wet, 0.1)
      }

      if (values.roomSize !== undefined) {
        safeRamp(node.roomSize, values.roomSize, 0.1)
      }

      // dampening is NOT synced — it is a rebuild property.
      // See class JSDoc for dynamic brightness alternatives.
    },
  })

  return <Provider>{props.children}</Provider>
}
