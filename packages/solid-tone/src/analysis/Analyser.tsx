/**
 * Analyser - FFT/Waveform Analysis
 *
 * Extracts FFT (frequency) or waveform (time domain) data.
 * Calls onData callback with analysis data for visualization.
 */

import type { JSX } from '@solidjs/web'
import { createEffect } from 'solid-js'
import * as Tone from 'tone'
import { createAudioNode } from '../primitives/createAudioNode.js'
import type { AnalyserProps } from './props.js'

// Re-export props type for consumers
export type { AnalyserProps } from './props.js'

/**
 * FFT and waveform analyser.
 *
 * Wraps Web Audio's AnalyserNode to extract frequency or time-domain data.
 * Type should be treated as constructor-only for stable output.
 *
 * @example
 * ```tsx
 * // FFT analysis for frequency visualization
 * <Analyser
 *   type="fft"
 *   size={512}
 *   onData={(fft) => drawFrequencyBars(fft)}
 * >
 *   <Synth id="lead" />
 * </Analyser>
 *
 * // Waveform analysis for oscilloscope display
 * <Analyser
 *   type="waveform"
 *   size={1024}
 *   onData={(wave) => drawOscilloscope(wave)}
 * >
 *   <Synth id="lead" />
 * </Analyser>
 *
 * // Multi-channel analysis
 * <Analyser
 *   channels={2}
 *   onData={(data) => {
 *     if (Array.isArray(data) && data.length > 1) {
 *       drawLeft(data[0])
 *       drawRight(data[1])
 *     }
 *   }}
 * >
 *   <Synth id="stereo" />
 * </Analyser>
 * ```
 */
export function Analyser(props: AnalyserProps): JSX.Element {
  const { instance: analyser, Provider } = createAudioNode(props, {
    factory: (values) => {
      // Build constructor options (type and channels are constructor-only)
      const options: Partial<Tone.AnalyserOptions> = {}

      if (values.type !== undefined) {
        options.type = values.type
      }
      if (values.channels !== undefined) {
        options.channels = values.channels
      }
      if (values.size !== undefined) {
        options.size = values.size
      }
      if (values.smoothing !== undefined) {
        options.smoothing = values.smoothing
      }

      return new Tone.Analyser(options)
    },
    sync: (node, values) => {
      // `type` is only read by the constructor.
      if (values.size !== undefined) {
        node.size = values.size
      }
      if (values.smoothing !== undefined) {
        node.smoothing = values.smoothing
      }
    },
  })

  // Poll analyser data at specified interval (only when callback is provided)
  // Note: Polling is required by Web Audio API - AnalyserNode has no event-based API
  createEffect(
    () => (props.onData ? (props.updateInterval ?? 50) : undefined),
    (interval) => {
      if (interval === undefined) return
      const timer = setInterval(() => {
        props.onData?.(analyser.getValue())
      }, interval)
      return () => clearInterval(timer)
    }
  )

  return <Provider>{props.children}</Provider>
}
