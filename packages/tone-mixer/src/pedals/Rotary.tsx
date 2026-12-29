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

export type RotarySpeed = 'slow' | 'fast'

export interface RotaryProps {
  /** Rotor speed: `'slow'` (Chorale) or `'fast'` (Tremolo) with asymmetric inertia ramps. Default `'slow'`. */
  speed?: RotarySpeed | undefined
  /** Modulation depth (`0..1`). Default `0.7`. */
  depth?: number | undefined
  /** Dry/wet parallel blend (`0..1`). Default `0` (transparent dry bypass). */
  wet?: number | undefined
  children?: JSX.Element
}

const HORN_HZ = { slow: 0.8, fast: 6.2 } as const
const DRUM_HZ = { slow: 0.65, fast: 5.2 } as const
const ACCEL_SEC = 1.4
const DECEL_SEC = 3.2

const clamp01 = (value: number | undefined, fallback: number): number => {
  if (value === undefined || !Number.isFinite(value)) return fallback
  return Math.min(1, Math.max(0, value))
}

/**
 * Zero-churn Leslie 122 rotary speaker cabinet:
 * `800 Hz` crossover splitting horn (fast AM + stereo pan swirl) and drum rotor
 * (slower AM) with authentic asymmetric acceleration/deceleration inertia ramps.
 */
export function Rotary(props: RotaryProps): JSX.Element {
  const { instance: output, Provider: OutputProvider } = createAudioNode(
    {},
    { factory: () => new Tone.Gain(1) }
  )
  const blend = createParallelBlend({ initialWet: 0, rampSec: 0.05 })
  blend.output.connect(output)

  const drumLpf = new Tone.Filter({
    type: 'lowpass',
    frequency: 800,
    Q: 0.707,
  })
  const hornHpf = new Tone.Filter({
    type: 'highpass',
    frequency: 800,
    Q: 0.707,
  })

  const drumGain = new Tone.Gain(1)
  const hornGain = new Tone.Gain(1)
  // Invert horn polarity so the 2nd-order Butterworth 800 Hz crossover sums all-pass flat.
  const hornPhaseMakeup = new Tone.Gain(-1)
  const hornPan = new Tone.Panner(0)
  // Unity compensation for coherent dry + all-pass wet equal-power blend.
  const wetMakeup = new Tone.Gain(0.74)

  // Tone.LFO connected to Tone.Gain.gain overrides the gain param directly.
  const drumLfo = new Tone.LFO({
    type: 'sine',
    frequency: DRUM_HZ.slow,
    min: 0.8,
    max: 1.15,
  }).start()
  const hornLfo = new Tone.LFO({
    type: 'sine',
    frequency: HORN_HZ.slow,
    min: 0.65,
    max: 1.25,
  }).start()
  const panLfo = new Tone.LFO({
    type: 'sine',
    frequency: HORN_HZ.slow,
    phase: 90,
    min: -0.65,
    max: 0.65,
  }).start()

  drumLfo.connect(drumGain.gain)
  hornLfo.connect(hornGain.gain)
  panLfo.connect(hornPan.pan)

  blend.wetSend.chain(drumLpf, drumGain, wetMakeup, blend.wetReturn)
  blend.wetSend.chain(hornHpf, hornGain, hornPhaseMakeup, hornPan, wetMakeup)

  onCleanup(() => {
    for (const node of [
      drumLfo,
      hornLfo,
      panLfo,
      drumLpf,
      hornHpf,
      drumGain,
      hornGain,
      hornPhaseMakeup,
      hornPan,
      wetMakeup,
    ]) {
      disposeNode(node)
    }
    blend.dispose()
  })

  let prevSpeed: RotarySpeed = 'slow'
  createAudioEffect(
    () => ({
      speed: props.speed ?? 'slow',
      depth: clamp01(props.depth, 0.7),
      wet: clamp01(props.wet, 0),
    }),
    ({ speed, depth, wet }) => {
      blend.setWet(wet, 0.05)

      const ramp =
        speed === prevSpeed ? 0.05 : speed === 'fast' ? ACCEL_SEC : DECEL_SEC
      prevSpeed = speed

      safeRamp(hornLfo.frequency, HORN_HZ[speed], ramp)
      safeRamp(panLfo.frequency, HORN_HZ[speed], ramp)
      safeRamp(drumLfo.frequency, DRUM_HZ[speed], ramp)

      drumLfo.min = 1 - depth * 0.22
      drumLfo.max = 1 + depth * 0.18
      hornLfo.min = 1 - depth * 0.32
      hornLfo.max = 1 + depth * 0.28
      panLfo.min = -depth * 0.8
      panLfo.max = depth * 0.8
    }
  )

  return (
    <OutputProvider>
      <AudioContext value={blend.input}>{props.children}</AudioContext>
    </OutputProvider>
  )
}
