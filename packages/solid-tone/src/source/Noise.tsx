/**
 * Noise - White, Pink, or Brown Noise Generator
 *
 * Produces continuous noise of various colors.
 * Uses createSource with Registry integration.
 */

import { safeRamp } from '@heygrady/tone-core/nodes'
import type { JSX } from '@solidjs/web'
import * as Tone from 'tone'
import { createSource } from '../primitives/createSource.js'
import type { NoiseProps } from './props.js'

// Re-export props type for consumers
export type { NoiseProps } from './props.js'

/**
 * Noise generator source.
 *
 * Generates continuous noise in white, pink, or brown colors.
 * Control via Registry or autoStart prop.
 *
 * Noise colors:
 * - white: Equal energy at all frequencies (bright, harsh)
 * - pink: Equal energy per octave (natural, balanced)
 * - brown: Low frequency emphasis (warm, rumbling)
 *
 * @example
 * ```tsx
 * // Auto-starting white noise
 * <Noise id="white-noise" type="white" autoStart />
 *
 * // Pink noise with fade in/out
 * <Noise id="ambient" type="pink" fadeIn={0.5} fadeOut={0.5} />
 *
 * // Control via Registry
 * const noise = useSourceControl(() => 'ambient')
 * noise()?.start()
 * noise()?.stop()
 * ```
 */
export function Noise(props: NoiseProps): JSX.Element {
  const { Provider } = createSource(props, {
    factory: (values) => {
      // Create noise with defaults, then set initial values
      const noiseNode = new Tone.Noise()

      if (values.type !== undefined) {
        noiseNode.type = values.type
      }
      if (values.playbackRate !== undefined) {
        noiseNode.playbackRate = values.playbackRate
      }
      if (values.fadeIn !== undefined) {
        noiseNode.fadeIn = values.fadeIn
      }
      if (values.fadeOut !== undefined) {
        noiseNode.fadeOut = values.fadeOut
      }
      if (values.volume !== undefined) {
        noiseNode.volume.value = values.volume
      }

      return noiseNode
    },
    sync: (node, values) => {
      if (values.type !== undefined) {
        node.type = values.type
      }
      if (values.playbackRate !== undefined) {
        node.playbackRate = values.playbackRate
      }
      if (values.fadeIn !== undefined) {
        node.fadeIn = values.fadeIn
      }
      if (values.fadeOut !== undefined) {
        node.fadeOut = values.fadeOut
      }
      // Use safeRamp for smooth volume transitions
      if (values.volume !== undefined) {
        safeRamp(node.volume, values.volume, 0.1)
      }
    },
  })

  return <Provider>{props.children}</Provider>
}
