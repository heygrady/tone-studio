/**
 * Compressor - Dynamic Range Compressor
 *
 * Reduces the dynamic range of audio by attenuating loud sounds.
 * Note: Compressor is NOT an effect (no wet/dry) - it directly processes the signal.
 */

import { safeRamp } from '@heygrady/tone-core/nodes'
import type { JSX } from '@solidjs/web'
import * as Tone from 'tone'
import { createAudioNode } from '../primitives/createAudioNode.js'
import type { CompressorProps } from './props.js'

// Re-export props type for consumers
export type { CompressorProps } from './props.js'

/**
 * Dynamic range compressor.
 *
 * @example
 * ```tsx
 * // Basic compression
 * <Compressor threshold={-24} ratio={4}>
 *   <Synth id="vocals" />
 * </Compressor>
 *
 * // Bus compressor (glue)
 * <Compressor
 *   threshold={-18}
 *   ratio={2}
 *   attack={0.003}
 *   release={0.25}
 *   knee={30}
 * >
 *   <Channel id="drum-bus">
 *     <Synth id="kick" />
 *     <Synth id="snare" />
 *   </Channel>
 * </Compressor>
 *
 * // Limiter-style (high ratio)
 * <Compressor threshold={-6} ratio={20} attack={0.001}>
 *   <Channel id="master">
 *     {children}
 *   </Channel>
 * </Compressor>
 * ```
 */
export function Compressor(props: CompressorProps): JSX.Element {
  const { Provider } = createAudioNode(props, {
    factory: (values) => {
      // Build options with only defined properties
      const options: Partial<Tone.CompressorOptions> = {}

      if (values.threshold !== undefined) {
        options.threshold = values.threshold
      }
      if (values.ratio !== undefined) {
        options.ratio = values.ratio
      }
      if (values.attack !== undefined) {
        options.attack = values.attack
      }
      if (values.release !== undefined) {
        options.release = values.release
      }
      if (values.knee !== undefined) {
        options.knee = values.knee
      }

      return new Tone.Compressor(options)
    },
    sync: (node, values) => {
      if (values.threshold !== undefined) {
        safeRamp(node.threshold, values.threshold, 0.1)
      }
      if (values.ratio !== undefined) {
        safeRamp(node.ratio, values.ratio, 0.1)
      }
      if (values.attack !== undefined) {
        safeRamp(node.attack, values.attack as number, 0.1)
      }
      if (values.release !== undefined) {
        safeRamp(node.release, values.release as number, 0.1)
      }
      if (values.knee !== undefined) {
        safeRamp(node.knee, values.knee, 0.1)
      }
    },
  })

  return <Provider>{props.children}</Provider>
}
