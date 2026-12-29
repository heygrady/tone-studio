import {
  AudioContext,
  createAudioEffect,
  createAudioNode,
} from '@heygrady/solid-tone/primitives'
import { disposeNode, safeRamp } from '@heygrady/tone-core/nodes'
import type { JSX } from '@solidjs/web'
import { onCleanup } from 'solid-js'
import * as Tone from 'tone'

const CURVE_LEN = 256
const GRIT_MAX_GAIN = 0.45

/** Precomputed soft-clip `tanh` waveshaper lookup table (unity-compensated). */
const GRIT_CURVE = Float32Array.from({ length: CURVE_LEN }, (_, i) => {
  const x = (i / (CURVE_LEN - 1)) * 2 - 1
  return Math.tanh(x * 2.8) / 2.0
})

const clamp01 = (value: number | undefined): number => {
  if (value === undefined || !Number.isFinite(value)) return 0
  return Math.min(1, Math.max(0, value))
}

export interface ParallelGritProps {
  /** Parallel upper-band saturation blend (`0..1`). Default `0` (transparent). */
  grit?: number | undefined
  children?: JSX.Element
}

/**
 * Permanent zero-churn bass sub/top crossover processor:
 * - Dry mono sub path (`LPF 120 Hz`) stays bone-dry and untouched.
 * - Parallel top path (`HPF 120 Hz` → gain-compensated dry/wet `tanh`
 *   WaveShaper) adds harmonic growl strictly above 120 Hz with no crossover
 *   notch and no uncompensated loudness jump.
 */
export function ParallelGrit(props: ParallelGritProps): JSX.Element {
  const { instance: output, Provider: OutputProvider } = createAudioNode(
    {},
    { factory: () => new Tone.Gain(1) }
  )
  const input = new Tone.Gain(1)
  const sub = new Tone.Filter({ type: 'lowpass', frequency: 120, Q: 0.707 })
  const top = new Tone.Filter({ type: 'highpass', frequency: 120, Q: 0.707 })
  const dryTopGain = new Tone.Gain(1)
  const shaper = new Tone.WaveShaper(GRIT_CURVE)
  const gritGain = new Tone.Gain(0)

  input.connect(sub)
  sub.connect(output)
  input.connect(top)
  top.chain(dryTopGain, output)
  top.chain(shaper, gritGain, output)

  onCleanup(() => {
    disposeNode(input)
    disposeNode(sub)
    disposeNode(top)
    disposeNode(dryTopGain)
    disposeNode(shaper)
    disposeNode(gritGain)
  })

  createAudioEffect(
    () => clamp01(props.grit),
    (amount) => {
      const wet = amount * GRIT_MAX_GAIN
      safeRamp(dryTopGain.gain, 1 - wet, 0.05)
      safeRamp(gritGain.gain, wet, 0.05)
    }
  )

  return (
    <OutputProvider>
      <AudioContext value={input}>{props.children}</AudioContext>
    </OutputProvider>
  )
}
