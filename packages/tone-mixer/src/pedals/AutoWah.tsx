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
const CLAMP_LEN = 256

/** Static clamp LUT mapping follower envelope into `[0, 1]` so hot signals never overshoot `scale.max`. */
const FOLLOWER_CLAMP_CURVE = Float32Array.from(
  { length: CLAMP_LEN },
  (_, i) => {
    const x = (i / (CLAMP_LEN - 1)) * 2 - 1
    return Math.min(1, Math.max(0, x))
  }
)

export type AutoWahMode = 'lowpass' | 'bandpass'

export interface AutoWahProps {
  /** Filter topology: `'lowpass'` (warm funk sweep) or `'bandpass'` (classic Mu-Tron III wah). Default `'lowpass'`. */
  mode?: AutoWahMode | undefined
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
 * fast `Tone.Follower` scaled for studio `-22 dBFS` stems driving a resonant
 * `'lowpass'` or `'bandpass'` sweep with bounded `Q <= 8.0` and unity
 * `createParallelBlend` compensation.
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
  const senseGain = new Tone.Gain(9.6)
  const follower = new Tone.Follower(0.02)
  const clampEnv = new Tone.WaveShaper(FOLLOWER_CLAMP_CURVE)
  const scale = new Tone.Scale(260, 260 * 2 ** 2.5)
  const makeup = new Tone.Gain(1.1)

  blend.wetSend.chain(filter, makeup, blend.wetReturn)
  blend.wetSend.chain(senseGain, follower, clampEnv, scale)
  scale.connect(filter.frequency)

  onCleanup(() => {
    for (const node of [filter, senseGain, follower, clampEnv, scale, makeup]) {
      disposeNode(node)
    }
    blend.dispose()
  })

  createAudioEffect(
    () => ({
      mode: (props.mode === 'bandpass' ? 'bandpass' : 'lowpass') as AutoWahMode,
      sensitivity: clamp(props.sensitivity, 0, 1, 0.55),
      baseFrequency: clamp(props.baseFrequency, 120, 1200, 260),
      octaves: clamp(props.octaves, 0.5, 4, 2.5),
      q: clamp(props.q, 0.5, MAX_AUTOWAH_Q, 3.2),
      wet: clamp(props.wet, 0, 1, 0),
    }),
    ({ mode, sensitivity, baseFrequency, octaves, q, wet }) => {
      blend.setWet(wet, 0.05)
      filter.type = mode
      // Scaled for studio -22 dBFS (~0.08 RMS) synth stems so plucks sweep richly into 1.5-4.5 kHz.
      safeRamp(senseGain.gain, 3.0 + sensitivity * 12.0, 0.05)
      safeRamp(filter.Q, q, 0.05)
      scale.min = baseFrequency
      scale.max = Math.min(12000, baseFrequency * 2 ** octaves)
      // Compensate bandpass energy narrowing vs in-phase lowpass blend while trimming high-Q resonance.
      const baseMakeup = mode === 'bandpass' ? 2.05 : 0.86
      safeRamp(makeup.gain, baseMakeup - (q / MAX_AUTOWAH_Q) * 0.22, 0.05)
    }
  )

  return (
    <OutputProvider>
      <AudioContext value={blend.input}>{props.children}</AudioContext>
    </OutputProvider>
  )
}
