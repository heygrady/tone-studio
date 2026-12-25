/**
 * Phaser - Swirling Modulation Effect
 *
 * Classic swirling effect using a series of modulated allpass filters
 * (notch filters). Creates that characteristic "swoosh" sound used in
 * psychedelic rock, synth pads, and electronic music.
 */

import { safeRamp } from '@heygrady/tone-core/nodes'
import type { JSX } from '@solidjs/web'
import * as Tone from 'tone'
import { createAudioNode } from '../primitives/createAudioNode.js'
import type { PhaserProps } from './modulation-props.js'

// Re-export props type for consumers
export type { PhaserProps } from './modulation-props.js'

/**
 * Phaser effect for swirling notch filter modulation.
 *
 * @example
 * ```tsx
 * // Classic phaser sweep
 * <Phaser frequency={0.5} octaves={3} stages={10} Q={10} wet={0.5}>
 *   <Synth id="lead" />
 * </Phaser>
 *
 * // Slow, deep phasing
 * <Phaser frequency={0.1} octaves={5} stages={12} baseFrequency={350} wet={0.7}>
 *   <Synth id="pad" />
 * </Phaser>
 * ```
 */
export function Phaser(props: PhaserProps): JSX.Element {
  const { Provider } = createAudioNode(props, {
    factory: (values) => {
      // Build options with only defined properties
      const options: Partial<Tone.PhaserOptions> = {}

      if (values.frequency !== undefined) {
        options.frequency = values.frequency
      }
      if (values.octaves !== undefined) {
        options.octaves = values.octaves
      }
      // stages is constructor-only (rebuilds filter chain)
      if (values.stages !== undefined) {
        options.stages = values.stages
      }
      if (values.Q !== undefined) {
        options.Q = values.Q
      }
      if (values.baseFrequency !== undefined) {
        options.baseFrequency = values.baseFrequency
      }

      return new Tone.Phaser(options)
    },
    sync: (node, values) => {
      if (values.wet !== undefined) {
        safeRamp(node.wet, values.wet, 0.1)
      }

      if (values.frequency !== undefined) {
        safeRamp(node.frequency, values.frequency, 0.1)
      }

      // octaves is a direct property (not a Signal)
      if (values.octaves !== undefined) {
        node.octaves = values.octaves
      }

      if (values.Q !== undefined) {
        safeRamp(node.Q, values.Q, 0.1)
      }

      // baseFrequency is a direct property (not a Signal)
      if (values.baseFrequency !== undefined) {
        node.baseFrequency = values.baseFrequency
      }

      // Note: stages is constructor-only and not updated reactively
    },
  })

  return <Provider>{props.children}</Provider>
}
