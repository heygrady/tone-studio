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

const MAX_AUTOWAH_Q = 8.0

export interface AutoWahProps {
  /** Envelope follower sensitivity (`0..1`). Default `0.55`. */
  sensitivity?: number | undefined
  /** Resting filter cutoff in Hz (`120..1200`). Default `260`. */
  baseFrequency?: number | undefined
  /** Sweep range in octaves (`0.5..4`). Default `2.5`. */
  octaves?: number | undefined
  /** Filter resonance Q (`0.5..8.0` clamped). Default `3.2`. */
  q?: number | undefined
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
 * Zero-churn Mu-Tron III envelope filter (Auto-Wah):
 * fast `Tone.Follower` driving a resonant lowpass/bandpass sweep with bounded
 * `Q <= 8.0` and unity `createParallelBlend` compensation.
 */
export function AutoWah(props: AutoWahProps): JSX.Element {
  const { instance: output, Provider: OutputProvider } = createAudioNode(
    {},
    { factory: () => new Tone.Gain(1) }
  )
  const blend = createParallelBlend({ initialWet: 0, rampSec: 0.05 })
  blend.output.connect(output)

  const filter = new Tone.Filter({
    type: 'lowpass',
    frequency: 260,
    Q: 3.2,
    rolloff: -12,
  })
  const senseGain = new Tone.Gain(2.5)
  const follower = new Tone.Follower(0.025)
  const scale = new Tone.Scale(260, 260 * 2 ** 2.5)
  const makeup = new Tone.Gain(1.1)

  blend.wetSend.chain(filter, makeup, blend.wetReturn)
  blend.wetSend.chain(senseGain, follower, scale)
  scale.connect(filter.frequency)

  onCleanup(() => {
    for (const node of [filter, senseGain, follower, scale, makeup]) {
      disposeNode(node)
    }
    blend.dispose()
  })

  createAudioEffect(
    () => ({
      sensitivity: clamp(props.sensitivity, 0, 1, 0.55),
      baseFrequency: clamp(props.baseFrequency, 120, 1200, 260),
      octaves: clamp(props.octaves, 0.5, 4, 2.5),
      q: clamp(props.q, 0.5, MAX_AUTOWAH_Q, 3.2),
      wet: clamp(props.wet, 0, 1, 0),
    }),
    ({ sensitivity, baseFrequency, octaves, q, wet }) => {
      blend.setWet(wet, 0.05)
      safeRamp(senseGain.gain, 0.6 + sensitivity * 4.4, 0.05)
      safeRamp(filter.Q, q, 0.05)
      scale.min = baseFrequency
      scale.max = Math.min(12000, baseFrequency * 2 ** octaves)
      // Gently trim resonance buildup at higher Q so RMS stays unity.
      safeRamp(makeup.gain, 1.15 - (q / MAX_AUTOWAH_Q) * 0.25, 0.05)
    }
  )

  return (
    <OutputProvider>
      <AudioContext value={blend.input}>{props.children}</AudioContext>
    </OutputProvider>
  )
}
