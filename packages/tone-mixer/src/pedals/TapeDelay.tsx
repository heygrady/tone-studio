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

export type TapeDelaySubdivision = '8n.' | '4n' | '8n'

export interface TapeDelayProps {
  /** Active tempo in BPM (`40..240`). Default `120`. */
  tempo?: number | undefined
  /** Rhythmic tap subdivision (`'8n.'` dotted-8th, `'4n'`, `'8n'`). Default `'8n.'`. */
  subdivision?: TapeDelaySubdivision | undefined
  /** Echo feedback (`0..0.68`, strictly bounded). Default `0.38`. */
  feedback?: number | undefined
  /** Dark tape lowpass cutoff in Hz (`800..8000`). Default `2800`. */
  toneHz?: number | undefined
  /** Dry/wet parallel blend (`0..1`). Default `0` (transparent dry bypass). */
  wet?: number | undefined
  children?: JSX.Element
}

const MAX_TAPE_FEEDBACK = 0.68
const SUBDIVISION_BEATS: Readonly<Record<TapeDelaySubdivision, number>> = {
  '8n.': 0.75,
  '4n': 1.0,
  '8n': 0.5,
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
 * Zero-churn Binson Echorec / Space Echo dotted-8th stereo tape delay:
 * `220 Hz` HPF → tempo-locked `PingPongDelay` → dark tape `LPF` with bounded
 * feedback (`<= 0.68`) and unity `createParallelBlend`.
 */
export function TapeDelay(props: TapeDelayProps): JSX.Element {
  const { instance: output, Provider: OutputProvider } = createAudioNode(
    {},
    { factory: () => new Tone.Gain(1) }
  )
  const blend = createParallelBlend({ initialWet: 0, rampSec: 0.05 })
  blend.output.connect(output)

  const hpf = new Tone.Filter({ type: 'highpass', frequency: 220, Q: 0.707 })
  const delay = new Tone.PingPongDelay({
    delayTime: 0.375,
    feedback: 0.38,
    maxDelay: 2,
    wet: 1,
  })
  const lpf = new Tone.Filter({ type: 'lowpass', frequency: 2800, Q: 0.6 })

  blend.wetSend.chain(hpf, delay, lpf, blend.wetReturn)

  onCleanup(() => {
    for (const node of [hpf, delay, lpf]) {
      disposeNode(node)
    }
    blend.dispose()
  })

  createAudioEffect(
    () => ({
      tempo: clamp(props.tempo, 40, 240, 120),
      subdivision: props.subdivision ?? '8n.',
      feedback: clamp(props.feedback, 0, MAX_TAPE_FEEDBACK, 0.38),
      toneHz: clamp(props.toneHz, 800, 8000, 2800),
      wet: clamp(props.wet, 0, 1, 0),
    }),
    ({ tempo, subdivision, feedback, toneHz, wet }) => {
      blend.setWet(wet, 0.05)
      const delaySec = Math.min(
        1.9,
        (60 / tempo) * SUBDIVISION_BEATS[subdivision]
      )
      safeRamp(delay.delayTime, delaySec, 0.08)
      safeRamp(delay.feedback, feedback, 0.05)
      safeRamp(lpf.frequency, toneHz, 0.05)
    }
  )

  return (
    <OutputProvider>
      <AudioContext value={blend.input}>{props.children}</AudioContext>
    </OutputProvider>
  )
}
