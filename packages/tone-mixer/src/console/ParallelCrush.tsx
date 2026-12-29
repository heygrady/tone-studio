import {
  AudioContext,
  createAudioEffect,
  createAudioNode,
} from '@heygrady/solid-tone/primitives'
import { disposeNode, safeRamp } from '@heygrady/tone-core/nodes'
import type { JSX } from '@solidjs/web'
import { onCleanup } from 'solid-js'
import * as Tone from 'tone'

/**
 * NY parallel compression makeup + blend:
 * The parallel branch compresses hard (`-26 dB`, `8:1`), so it uses `+6 dB`
 * makeup (`2.0x`) blended subtly (`0..0.12`, max `0.24x`) on top of an
 * un-attenuated unity dry kit (`dry.gain = 1.0`). Turning `crush` up always
 * adds warm body/density without attenuating dry drums or causing a volume jump.
 */
const CRUSH_MAKEUP_GAIN = 2.0
const CRUSH_MAX_BLEND = 0.12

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
 * keeps the dry kit at unity (`1.0`) and adds a heavily compressed (`-26 dB, 8:1`)
 * parallel copy with `+6 dB` makeup gain scaled by `crush * 0.25`.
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
      safeRamp(dry.gain, 1, 0.05)
      safeRamp(
        crushGain.gain,
        amount * CRUSH_MAKEUP_GAIN * CRUSH_MAX_BLEND,
        0.05
      )
    }
  )

  return (
    <OutputProvider>
      <AudioContext value={input}>{props.children}</AudioContext>
    </OutputProvider>
  )
}
