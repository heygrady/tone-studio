import {
  AudioContext,
  createAudioEffect,
  createAudioNode,
} from '@heygrady/solid-tone/primitives'
import { disposeNode, safeRamp } from '@heygrady/tone-core/nodes'
import type { JSX } from '@solidjs/web'
import { onCleanup } from 'solid-js'
import * as Tone from 'tone'

const CRUSH_MAX_GAIN = 0.35

const clamp01 = (value: number | undefined): number => {
  if (value === undefined || !Number.isFinite(value)) return 0
  return Math.min(1, Math.max(0, value))
}

export interface ParallelCrushProps {
  /** Parallel "NY Compression" blend amount (`0..1`). Default `0` (dry only). */
  crush?: number | undefined
  children?: JSX.Element
}

/**
 * Permanent zero-churn parallel drum bus compressor ("NY Crush"):
 * blends the dry signal with a heavily compressed (`-26 dB, 8:1`) parallel copy
 * using unity-compensated gains (`dry = 1 / (1 + c*0.35)`, `wet = c*0.35 / (1 + c*0.35)`).
 */
export function ParallelCrush(props: ParallelCrushProps): JSX.Element {
  const { instance: output, Provider: OutputProvider } = createAudioNode(
    {},
    { factory: () => new Tone.Gain(1) }
  )
  const input = new Tone.Gain(1)
  const dry = new Tone.Gain(1)
  const comp = new Tone.Compressor({
    threshold: -26,
    ratio: 8,
    attack: 0.005,
    release: 0.12,
  })
  const crushGain = new Tone.Gain(0)

  input.chain(dry, output)
  input.chain(comp, crushGain, output)

  onCleanup(() => {
    disposeNode(input)
    disposeNode(dry)
    disposeNode(comp)
    disposeNode(crushGain)
  })

  createAudioEffect(
    () => clamp01(props.crush),
    (amount) => {
      const ratio = amount * CRUSH_MAX_GAIN
      const norm = 1 / (1 + ratio)
      safeRamp(dry.gain, norm, 0.05)
      safeRamp(crushGain.gain, ratio * norm, 0.05)
    }
  )

  return (
    <OutputProvider>
      <AudioContext value={input}>{props.children}</AudioContext>
    </OutputProvider>
  )
}
