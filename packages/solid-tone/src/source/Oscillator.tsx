/**
 * Oscillator - Basic Waveform Generator
 *
 * Produces continuous waveforms (sine, square, sawtooth, triangle, custom).
 * Uses createSource with Registry integration.
 */

import { safeRamp } from '@heygrady/tone-core/nodes'
import type { JSX } from '@solidjs/web'
import * as Tone from 'tone'
import { createSource } from '../primitives/createSource.js'
import type { OscillatorProps } from './props.js'

// Re-export props type for consumers
export type { OscillatorProps } from './props.js'

/**
 * Basic oscillator source.
 *
 * Generates continuous waveforms at the specified frequency.
 * Control via Registry or autoStart prop.
 *
 * @example
 * ```tsx
 * // Auto-starting 440Hz sine wave
 * <Oscillator id="test-tone" frequency={440} type="sine" autoStart />
 *
 * // Controlled oscillator
 * <Oscillator id="osc-1" frequency={220} type="square" />
 *
 * // Control via Registry
 * const osc = useSourceControl(() => 'osc-1')
 * osc()?.start()
 * osc()?.setParam('frequency', 440)
 * osc()?.stop()
 * ```
 */
export function Oscillator(props: OscillatorProps): JSX.Element {
  const { Provider } = createSource(props, {
    factory: (values) => {
      // Create oscillator with defaults, then set initial values
      const oscillator = new Tone.Oscillator()

      if (values.type !== undefined) {
        oscillator.type = values.type
      }
      if (values.frequency !== undefined) {
        oscillator.frequency.value = values.frequency
      }
      if (values.detune !== undefined) {
        oscillator.detune.value = values.detune
      }
      if (values.phase !== undefined) {
        oscillator.phase = values.phase
      }
      if (values.volume !== undefined) {
        oscillator.volume.value = values.volume
      }

      return oscillator
    },
    sync: (node, values) => {
      if (values.type !== undefined) {
        node.type = values.type
      }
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
      if (values.volume !== undefined) {
        safeRamp(node.volume, values.volume, 0.1)
      }
    },
  })

  return <Provider>{props.children}</Provider>
}
