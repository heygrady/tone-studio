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

export type OverdriveMode = 'ts' | 'muff'

export interface OverdriveProps {
  /** Circuit voice: `'ts'` (Tube Screamer mid-push) or `'muff'` (Big Muff fuzz). Default `'ts'`. */
  mode?: OverdriveMode | undefined
  /** Saturation drive (`0..1`). Default `0.45`. */
  drive?: number | undefined
  /** Post-clipping tone filter (`0..1`, dark to bright). Default `0.55`. */
  tone?: number | undefined
  /** Dry/wet parallel blend (`0..1`). Default `0` (transparent dry bypass). */
  wet?: number | undefined
  children?: JSX.Element
}

const CURVE_LEN = 512

/** Asymmetric soft-clipping Tube Screamer curve (unity small-signal slope, warm even+odd harmonics). */
const TS_CURVE = Float32Array.from({ length: CURVE_LEN }, (_, i) => {
  const x = (i / (CURVE_LEN - 1)) * 2 - 1
  return x >= 0 ? Math.tanh(x * 2.6) / 2.6 : Math.tanh(x * 2.1) / 2.2
})

/** Symmetric high-gain Big Muff fuzz curve (unity small-signal slope, dense sustain ceiling). */
const MUFF_CURVE = Float32Array.from({ length: CURVE_LEN }, (_, i) => {
  const x = (i / (CURVE_LEN - 1)) * 2 - 1
  return Math.tanh(x * 4.5) / 4.5
})

const clamp01 = (value: number | undefined, fallback: number): number => {
  if (value === undefined || !Number.isFinite(value)) return fallback
  return Math.min(1, Math.max(0, value))
}

/**
 * Zero-churn classic guitar overdrive/fuzz stompbox (`'ts'` Tube Screamer &
 * `'muff'` Big Muff) with immutable waveshaper LUTs and RMS unity compensation.
 */
export function Overdrive(props: OverdriveProps): JSX.Element {
  const { instance: output, Provider: OutputProvider } = createAudioNode(
    {},
    { factory: () => new Tone.Gain(1) }
  )
  const blend = createParallelBlend({ initialWet: 0, rampSec: 0.05 })
  blend.output.connect(output)

  // Tube Screamer branch: 420 Hz pre-HPF -> drive -> asymmetric LUT -> LP tone -> makeup
  const tsHpf = new Tone.Filter({ type: 'highpass', frequency: 420, Q: 0.707 })
  const tsDrive = new Tone.Gain(1.8)
  const tsShaper = new Tone.WaveShaper(TS_CURVE)
  const tsTone = new Tone.Filter({ type: 'lowpass', frequency: 4500, Q: 0.6 })
  const tsGain = new Tone.Gain(0.8)

  // Big Muff branch: fat low -> drive -> symmetric LUT -> mid-scoop -> LP tone -> makeup
  const muffDrive = new Tone.Gain(2.4)
  const muffShaper = new Tone.WaveShaper(MUFF_CURVE)
  const muffScoop = new Tone.Filter({
    type: 'peaking',
    frequency: 900,
    Q: 0.9,
    gain: -4.5,
  })
  const muffTone = new Tone.Filter({ type: 'lowpass', frequency: 3800, Q: 0.6 })
  const muffGain = new Tone.Gain(0)

  blend.wetSend.chain(tsHpf, tsDrive, tsShaper, tsTone, tsGain, blend.wetReturn)
  blend.wetSend.chain(
    muffDrive,
    muffShaper,
    muffScoop,
    muffTone,
    muffGain,
    blend.wetReturn
  )

  onCleanup(() => {
    for (const node of [
      tsHpf,
      tsDrive,
      tsShaper,
      tsTone,
      tsGain,
      muffDrive,
      muffShaper,
      muffScoop,
      muffTone,
      muffGain,
    ]) {
      disposeNode(node)
    }
    blend.dispose()
  })

  createAudioEffect(
    () => ({
      mode: props.mode ?? 'ts',
      drive: clamp01(props.drive, 0.45),
      tone: clamp01(props.tone, 0.55),
      wet: clamp01(props.wet, 0),
    }),
    ({ mode, drive, tone, wet }) => {
      blend.setWet(wet, 0.05)

      const tsDriveGain = 1 + drive * 4.0
      const tsMakeup = 1.05 / (1 + drive * 1.15)
      const tsCutoff = 1800 + tone * 6200
      safeRamp(tsDrive.gain, tsDriveGain, 0.05)
      safeRamp(tsTone.frequency, tsCutoff, 0.05)
      safeRamp(tsGain.gain, mode === 'ts' ? tsMakeup : 0, 0.05)

      const muffDriveGain = 1.4 + drive * 5.6
      const muffMakeup = 0.62 / (1 + drive * 0.95)
      const muffCutoff = 1500 + tone * 5500
      safeRamp(muffDrive.gain, muffDriveGain, 0.05)
      safeRamp(muffTone.frequency, muffCutoff, 0.05)
      safeRamp(muffGain.gain, mode === 'muff' ? muffMakeup : 0, 0.05)
    }
  )

  return (
    <OutputProvider>
      <AudioContext value={blend.input}>{props.children}</AudioContext>
    </OutputProvider>
  )
}
