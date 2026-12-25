/**
 * PulseOscillator - Variable Pulse Width Oscillator
 *
 * Generates pulse waves with adjustable pulse width (duty cycle).
 * Classic chiptune and retro synth sound.
 * Uses createSource with Registry integration.
 */

import { safeRamp } from '@heygrady/tone-core/nodes'
import type { JSX } from '@solidjs/web'
import * as Tone from 'tone'
import { createSource } from '../primitives/createSource.js'
import type { PulseOscillatorProps } from './props.js'

// Re-export props type for consumers
export type { PulseOscillatorProps } from './props.js'

/**
 * Pulse oscillator with variable width.
 *
 * Generates pulse waves where width controls the duty cycle:
 * - width: 0.5 = square wave (50% duty)
 * - width: 0.2 = thin pulse (20% duty)
 * - width: 0.8 = inverted thin pulse (80% duty)
 *
 * @example
 * ```tsx
 * // Square wave (50% pulse width)
 * <PulseOscillator
 *   id="square"
 *   frequency={440}
 *   width={0.5}
 *   autoStart
 * />
 *
 * // Thin pulse for chiptune bass
 * <PulseOscillator
 *   id="chiptune-bass"
 *   frequency={110}
 *   width={0.2}
 * />
 *
 * // Control via Registry
 * const pulse = useSourceControl(() => 'square')
 * pulse()?.start()
 * pulse()?.setParam('width', 0.3)
 * pulse()?.stop()
 * ```
 */
export function PulseOscillator(props: PulseOscillatorProps): JSX.Element {
  const { Provider } = createSource(props, {
    factory: (values) => {
      // Create oscillator with defaults, then set initial values
      const oscillator = new Tone.PulseOscillator()

      if (values.frequency !== undefined) {
        oscillator.frequency.value = values.frequency
      }
      if (values.detune !== undefined) {
        oscillator.detune.value = values.detune
      }
      if (values.phase !== undefined) {
        oscillator.phase = values.phase
      }
      if (values.width !== undefined) {
        oscillator.width.value = values.width
      }
      if (values.volume !== undefined) {
        oscillator.volume.value = values.volume
      }

      return oscillator
    },
    sync: (node, values) => {
      // Use safeRamp for all Signal properties (supports string notation like "C4")
      if (values.frequency !== undefined) {
        safeRamp(node.frequency, values.frequency, 0.1)
      }
      if (values.detune !== undefined) {
        safeRamp(node.detune, values.detune, 0.1)
      }
      if (values.phase !== undefined) {
        node.phase = values.phase
      }
      if (values.width !== undefined) {
        safeRamp(node.width, values.width, 0.1)
      }
      if (values.volume !== undefined) {
        safeRamp(node.volume, values.volume, 0.1)
      }
    },
  })

  return <Provider>{props.children}</Provider>
}
