/**
 * PWMOscillator - Pulse Width Modulation Oscillator
 *
 * Automatically modulates pulse width via an internal LFO.
 * Classic analog synth sound with moving harmonic content.
 * Uses createSource with Registry integration.
 */

import { safeRamp } from '@heygrady/tone-core/nodes'
import type { JSX } from '@solidjs/web'
import * as Tone from 'tone'
import { createSource } from '../primitives/createSource.js'
import type { PWMOscillatorProps } from './props.js'

// Re-export props type for consumers
export type { PWMOscillatorProps } from './props.js'

/**
 * Pulse width modulation oscillator.
 *
 * A pulse oscillator with an internal LFO that automatically
 * modulates the pulse width, creating a rich, animated sound.
 *
 * @example
 * ```tsx
 * // Classic PWM bass
 * <PWMOscillator
 *   id="pwm-bass"
 *   frequency={110}
 *   modulationFrequency={0.4}
 *   autoStart
 * />
 *
 * // Fast PWM for strings
 * <PWMOscillator
 *   id="pwm-strings"
 *   frequency={220}
 *   modulationFrequency={2}
 * />
 *
 * // Control via Registry
 * const pwm = useSourceControl(() => 'pwm-bass')
 * pwm()?.start()
 * pwm()?.setParam('modulationFrequency', 0.8)
 * pwm()?.stop()
 * ```
 */
export function PWMOscillator(props: PWMOscillatorProps): JSX.Element {
  const { Provider } = createSource(props, {
    factory: (values) => {
      // Create oscillator with defaults, then set initial values
      const oscillator = new Tone.PWMOscillator()

      if (values.frequency !== undefined) {
        oscillator.frequency.value = values.frequency
      }
      if (values.detune !== undefined) {
        oscillator.detune.value = values.detune
      }
      if (values.phase !== undefined) {
        oscillator.phase = values.phase
      }
      if (values.modulationFrequency !== undefined) {
        oscillator.modulationFrequency.value = values.modulationFrequency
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
      // modulationFrequency is a Signal (supports time notation like "4n")
      if (values.modulationFrequency !== undefined) {
        safeRamp(node.modulationFrequency, values.modulationFrequency, 0.1)
      }
      if (values.volume !== undefined) {
        safeRamp(node.volume, values.volume, 0.1)
      }
    },
  })

  return <Provider>{props.children}</Provider>
}
