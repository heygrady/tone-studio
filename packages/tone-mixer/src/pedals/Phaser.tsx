import {
  AudioContext,
  createAudioEffect,
  createAudioNode,
} from '@heygrady/solid-tone/primitives'
import {
  createParallelBlend,
  disposeNode,
  safeRamp,
} from '@heygrady/tone-core/nodes'
import type { JSX } from '@solidjs/web'
import { onCleanup } from 'solid-js'
import * as Tone from 'tone'

const MAX_PHASER_FEEDBACK = 0.72

export interface PhaserProps {
  /** LFO sweep rate in Hz (`0.05..8`). Default `0.5`. */
  rate?: number | undefined
  /** Sweep depth in octaves scaling (`0..1`). Default `0.65`. */
  depth?: number | undefined
  /** Resonant feedback (`0..0.72`, strictly bounded against runaway). Default `0.35`. */
  feedback?: number | undefined
  /** Base notch center frequency in Hz (`100..2000`). Default `350`. */
  baseFrequency?: number | undefined
  /** Dry/wet parallel blend (`0..1`). Default `0` (transparent dry bypass). */
  wet?: number | undefined
  children?: JSX.Element
}

const clamp = (
  value: number | undefined,
  low: number,
  high: number,
  fallback: number
): number => {
  if (value === undefined || !Number.isFinite(value)) return fallback
  return Math.min(high, Math.max(low, value))
}

/**
 * Zero-churn 4-stage allpass phaser (MXR Phase 90 / EHX Small Stone style)
 * with strictly bounded feedback (`<= 0.72`) and unity `createParallelBlend`.
 */
export function Phaser(props: PhaserProps): JSX.Element {
  const { instance: output, Provider: OutputProvider } = createAudioNode(
    {},
    { factory: () => new Tone.Gain(1) }
  )
  const blend = createParallelBlend({ initialWet: 0, rampSec: 0.05 })
  blend.output.connect(output)

  const phaser = new Tone.Phaser({
    frequency: 0.5,
    octaves: 2.5,
    stages: 4,
    Q: 4,
    baseFrequency: 350,
    wet: 1,
  })
  const makeup = new Tone.Gain(0.78)

  blend.wetSend.chain(phaser, makeup, blend.wetReturn)

  onCleanup(() => {
    disposeNode(phaser)
    disposeNode(makeup)
    blend.dispose()
  })

  createAudioEffect(
    () => ({
      rate: clamp(props.rate, 0.05, 8, 0.5),
      depth: clamp(props.depth, 0, 1, 0.65),
      feedback: clamp(props.feedback, 0, MAX_PHASER_FEEDBACK, 0.35),
      baseFrequency: clamp(props.baseFrequency, 100, 2000, 350),
      wet: clamp(props.wet, 0, 1, 0),
    }),
    ({ rate, depth, feedback, baseFrequency, wet }) => {
      blend.setWet(wet, 0.05)
      safeRamp(phaser.frequency, rate, 0.05)
      phaser.octaves = 0.5 + depth * 3.5
      phaser.baseFrequency = baseFrequency
      // Map bounded feedback onto phaser Q resonance safely (2..8.5).
      safeRamp(phaser.Q, 2 + (feedback / MAX_PHASER_FEEDBACK) * 6.5, 0.05)
    }
  )

  return (
    <OutputProvider>
      <AudioContext value={blend.input}>{props.children}</AudioContext>
    </OutputProvider>
  )
}
