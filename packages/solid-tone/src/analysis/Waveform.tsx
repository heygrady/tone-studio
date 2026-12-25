/**
 * Waveform - Time Domain Display
 *
 * Simplified waveform analyzer for oscilloscope-style visualization.
 * Calls onData callback with waveform samples.
 */

import type { JSX } from '@solidjs/web'
import { createEffect } from 'solid-js'
import * as Tone from 'tone'
import { createAudioNode } from '../primitives/createAudioNode.js'
import type { WaveformProps } from './props.js'

// Re-export props type for consumers
export type { WaveformProps } from './props.js'

/**
 * Waveform analyser for time-domain visualization.
 *
 * Captures snapshots of the audio waveform for oscilloscope display.
 * Simpler than Analyser - just size and waveform data.
 *
 * @example
 * ```tsx
 * // Basic waveform display
 * <Waveform
 *   size={1024}
 *   onData={(wave) => drawWaveform(wave)}
 * >
 *   <Synth id="lead" />
 * </Waveform>
 *
 * // Higher resolution with faster updates
 * <Waveform
 *   size={2048}
 *   updateInterval={16}  // ~60fps
 *   onData={(wave) => drawOscilloscope(wave)}
 * >
 *   <Oscillator id="osc" frequency={440} autoStart />
 * </Waveform>
 * ```
 */
export function Waveform(props: WaveformProps): JSX.Element {
  const { instance: waveform, Provider } = createAudioNode(props, {
    factory: (values) => {
      const waveformNode = new Tone.Waveform()

      if (values.size !== undefined) {
        waveformNode.size = values.size
      }

      return waveformNode
    },
    sync: (node, values) => {
      if (values.size !== undefined) {
        node.size = values.size
      }
    },
  })

  // Poll waveform data at specified interval (only when callback is provided)
  // Note: Polling is required by Web Audio API - Waveform has no event-based API
  createEffect(
    () => (props.onData ? (props.updateInterval ?? 50) : undefined),
    (interval) => {
      if (interval === undefined) return
      const timer = setInterval(() => {
        props.onData?.(waveform.getValue())
      }, interval)
      return () => clearInterval(timer)
    }
  )

  return <Provider>{props.children}</Provider>
}
