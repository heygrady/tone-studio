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

export interface TremoloProps {
  /** Modulation rate in Hz (`0.2..16`). Default `4.5`. */
  rate?: number | undefined
  /** Amplitude modulation depth (`0..1`). Default `0.55`. */
  depth?: number | undefined
  /** `false` = Fender Twin mono tremolo; `true` = Rhodes stereo auto-pan (`180°` spread). Default `false`. */
  stereo?: boolean | undefined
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
 * Exact RMS compensation for sinusoidal amplitude modulation `1 - d * (1 - cos)/2`:
 * mean squared gain is `1 - d + 0.375 * d^2`, so dividing by its square root
 * preserves unity average loudness across all modulation depths.
 */
function tremoloMakeupGain(depth: number): number {
  const meanSquare = Math.max(0.25, 1 - depth + 0.375 * depth * depth)
  return 1 / Math.sqrt(meanSquare)
}

/**
 * Zero-churn Fender Twin / Rhodes suitcase tremolo & stereo auto-pan pedal
 * with exact RMS average-power compensation.
 */
export function Tremolo(props: TremoloProps): JSX.Element {
  const { instance: output, Provider: OutputProvider } = createAudioNode(
    {},
    { factory: () => new Tone.Gain(1) }
  )
  const blend = createParallelBlend({ initialWet: 0, rampSec: 0.05 })
  blend.output.connect(output)

  const tremolo = new Tone.Tremolo({
    frequency: 4.5,
    depth: 0.55,
    spread: 0,
    wet: 1,
  }).start()
  const makeup = new Tone.Gain(tremoloMakeupGain(0.55))

  blend.wetSend.chain(tremolo, makeup, blend.wetReturn)

  onCleanup(() => {
    disposeNode(tremolo)
    disposeNode(makeup)
    blend.dispose()
  })

  createAudioEffect(
    () => ({
      rate: clamp(props.rate, 0.2, 16, 4.5),
      depth: clamp(props.depth, 0, 1, 0.55),
      stereo: props.stereo ?? false,
      wet: clamp(props.wet, 0, 1, 0),
    }),
    ({ rate, depth, stereo, wet }) => {
      blend.setWet(wet, 0.05)
      safeRamp(tremolo.frequency, rate, 0.05)
      safeRamp(tremolo.depth, depth, 0.05)
      tremolo.spread = stereo ? 180 : 0
      // Equal-power cos/sin blend boosts coherent dry+AM wet by cos+sin (up to +3 dB).
      const angle = wet * Math.PI * 0.5
      const coherentTrim = stereo
        ? 1
        : 1 / Math.max(1, Math.cos(angle) + Math.sin(angle))
      safeRamp(output.gain, coherentTrim, 0.05)
      safeRamp(makeup.gain, tremoloMakeupGain(depth), 0.05)
    }
  )

  return (
    <OutputProvider>
      <AudioContext value={blend.input}>{props.children}</AudioContext>
    </OutputProvider>
  )
}
