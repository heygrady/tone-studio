/**
 * FatOscillator - SuperSaw/Detuned Oscillator Bank
 *
 * Multiple slightly detuned oscillators playing in unison.
 * Classic "SuperSaw" sound for thick leads and pads.
 * Uses createSource with Registry integration.
 */

import { safeRamp } from '@heygrady/tone-core/nodes'
import type { JSX } from '@solidjs/web'
import * as Tone from 'tone'
import { createSource } from '../primitives/createSource.js'
import type { FatOscillatorProps } from './props.js'

// Re-export props type for consumers
export type { FatOscillatorProps } from './props.js'

/**
 * Fat oscillator with multiple detuned voices.
 *
 * Creates thick, wide sounds by stacking multiple oscillators
 * with slight frequency offsets (detune spread).
 *
 * @example
 * ```tsx
 * // Classic SuperSaw
 * <FatOscillator
 *   id="supersaw"
 *   frequency={110}
 *   type="sawtooth"
 *   count={7}
 *   spread={30}
 *   autoStart
 * />
 *
 * // Thick square lead
 * <FatOscillator
 *   id="fat-square"
 *   frequency={220}
 *   type="square"
 *   count={3}
 *   spread={15}
 * />
 *
 * // Control via Registry
 * const saw = useSourceControl(() => 'supersaw')
 * saw()?.start()
 * saw()?.setParam('frequency', 220)
 * saw()?.stop()
 * ```
 */
export function FatOscillator(props: FatOscillatorProps): JSX.Element {
  const { Provider } = createSource(props, {
    factory: (values) => {
      // Create oscillator with defaults, then set initial values
      const oscillator = new Tone.FatOscillator()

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
      if (values.count !== undefined) {
        oscillator.count = values.count
      }
      if (values.spread !== undefined) {
        oscillator.spread = values.spread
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
      if (values.count !== undefined) {
        node.count = values.count
      }
      if (values.spread !== undefined) {
        node.spread = values.spread
      }
      if (values.volume !== undefined) {
        safeRamp(node.volume, values.volume, 0.1)
      }
    },
  })

  return <Provider>{props.children}</Provider>
}
