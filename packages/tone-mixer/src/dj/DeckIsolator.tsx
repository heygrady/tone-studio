import {
  AudioContext,
  createAudioEffect,
  createAudioNode,
} from '@heygrady/solid-tone/primitives'
import { disposeNode, safeRamp } from '@heygrady/tone-core/nodes'
import type { JSX } from '@solidjs/web'
import { onCleanup } from 'solid-js'
import * as Tone from 'tone'

export interface DeckIsolatorProps {
  /** Low isolator band (`0..1`, `0` = full kill, `1` = 0 dB unity). Default `1`. */
  low?: number | undefined
  /** Mid isolator band (`0..1`, `0` = full kill, `1` = 0 dB unity). Default `1`. */
  mid?: number | undefined
  /** High isolator band (`0..1`, `0` = full kill, `1` = 0 dB unity). Default `1`. */
  high?: number | undefined
  /** Bipolar Color FX filter (`-1..+1`: `<0` resonant LPF, `0` bypass, `>0` resonant HPF). Default `0`. */
  colorFilter?: number | undefined
  /** Deck level fader (`0..1`). Default `1`. */
  gain?: number | undefined
  children?: JSX.Element
}

const LOW_MID_HZ = 250
const MID_HIGH_HZ = 2500
const BUTTERWORTH_Q = Math.SQRT1_2
const LPF_OPEN_HZ = 20_000
const LPF_CLOSED_HZ = 220
const HPF_OPEN_HZ = 20
const HPF_CLOSED_HZ = 4500
const RAMP_SEC = 0.03

const clamp = (
  value: number | undefined,
  min: number,
  max: number,
  fallback: number
): number => {
  if (value === undefined || !Number.isFinite(value)) return fallback
  return Math.min(max, Math.max(min, value))
}

/**
 * Pioneer DJM-900NXS2-inspired per-deck DJ strip:
 * 3-band 4th-order Linkwitz-Riley (`250 Hz` / `2500 Hz`) kill EQ isolator,
 * bipolar resonant Color FX filter (`LPF ← 0 → HPF`), and smooth deck fader.
 *
 * Permanently mounted with zero teardown churn and `safeRamp` de-zippering.
 */
export function DeckIsolator(props: DeckIsolatorProps): JSX.Element {
  const { instance: output, Provider: OutputProvider } = createAudioNode(
    {},
    { factory: () => new Tone.Gain(1) }
  )

  const input = new Tone.Gain(1)
  const eqSum = new Tone.Gain(1)

  // 4th-order Linkwitz-Riley (2x cascaded 2nd-order Butterworth) at 250 Hz:
  // sums in-phase and magnitude-flat while providing -24 dB/oct isolation on kill.
  const lowLpf1 = new Tone.Filter({
    type: 'lowpass',
    frequency: LOW_MID_HZ,
    Q: BUTTERWORTH_Q,
  })
  const lowLpf2 = new Tone.Filter({
    type: 'lowpass',
    frequency: LOW_MID_HZ,
    Q: BUTTERWORTH_Q,
  })
  const lowGain = new Tone.Gain(1)

  const upperHpf1 = new Tone.Filter({
    type: 'highpass',
    frequency: LOW_MID_HZ,
    Q: BUTTERWORTH_Q,
  })
  const upperHpf2 = new Tone.Filter({
    type: 'highpass',
    frequency: LOW_MID_HZ,
    Q: BUTTERWORTH_Q,
  })

  // Second 4th-order Linkwitz-Riley split at 2500 Hz for Mid and High bands.
  const midLpf1 = new Tone.Filter({
    type: 'lowpass',
    frequency: MID_HIGH_HZ,
    Q: BUTTERWORTH_Q,
  })
  const midLpf2 = new Tone.Filter({
    type: 'lowpass',
    frequency: MID_HIGH_HZ,
    Q: BUTTERWORTH_Q,
  })
  const midGain = new Tone.Gain(1)

  const highHpf1 = new Tone.Filter({
    type: 'highpass',
    frequency: MID_HIGH_HZ,
    Q: BUTTERWORTH_Q,
  })
  const highHpf2 = new Tone.Filter({
    type: 'highpass',
    frequency: MID_HIGH_HZ,
    Q: BUTTERWORTH_Q,
  })
  const highGain = new Tone.Gain(1)

  // Bipolar Color FX filters (both transparent at colorFilter = 0).
  const colorLpf = new Tone.Filter({
    type: 'lowpass',
    frequency: LPF_OPEN_HZ,
    Q: BUTTERWORTH_Q,
  })
  const colorHpf = new Tone.Filter({
    type: 'highpass',
    frequency: HPF_OPEN_HZ,
    Q: BUTTERWORTH_Q,
  })
  const faderGain = new Tone.Gain(1)

  input.chain(lowLpf1, lowLpf2, lowGain, eqSum)
  input.chain(upperHpf1, upperHpf2)
  upperHpf2.chain(midLpf1, midLpf2, midGain, eqSum)
  upperHpf2.chain(highHpf1, highHpf2, highGain, eqSum)
  eqSum.chain(colorLpf, colorHpf, faderGain, output)

  onCleanup(() => {
    for (const node of [
      input,
      lowLpf1,
      lowLpf2,
      lowGain,
      upperHpf1,
      upperHpf2,
      midLpf1,
      midLpf2,
      midGain,
      highHpf1,
      highHpf2,
      highGain,
      eqSum,
      colorLpf,
      colorHpf,
      faderGain,
    ]) {
      disposeNode(node)
    }
  })

  createAudioEffect(
    () => ({
      low: clamp(props.low, 0, 1, 1),
      mid: clamp(props.mid, 0, 1, 1),
      high: clamp(props.high, 0, 1, 1),
      colorFilter: clamp(props.colorFilter, -1, 1, 0),
      gain: clamp(props.gain, 0, 1, 1),
    }),
    ({ low, mid, high, colorFilter, gain }) => {
      safeRamp(lowGain.gain, low, RAMP_SEC)
      safeRamp(midGain.gain, mid, RAMP_SEC)
      safeRamp(highGain.gain, high, RAMP_SEC)
      safeRamp(faderGain.gain, gain, RAMP_SEC)

      if (colorFilter < -0.001) {
        const t = -colorFilter
        const lpfHz = LPF_OPEN_HZ * (LPF_CLOSED_HZ / LPF_OPEN_HZ) ** t
        safeRamp(colorLpf.frequency, lpfHz, RAMP_SEC)
        safeRamp(colorLpf.Q, BUTTERWORTH_Q + t * 2.2, RAMP_SEC)
        safeRamp(colorHpf.frequency, HPF_OPEN_HZ, RAMP_SEC)
        safeRamp(colorHpf.Q, BUTTERWORTH_Q, RAMP_SEC)
      } else if (colorFilter > 0.001) {
        const t = colorFilter
        const hpfHz = HPF_OPEN_HZ * (HPF_CLOSED_HZ / HPF_OPEN_HZ) ** t
        safeRamp(colorHpf.frequency, hpfHz, RAMP_SEC)
        safeRamp(colorHpf.Q, BUTTERWORTH_Q + t * 2.2, RAMP_SEC)
        safeRamp(colorLpf.frequency, LPF_OPEN_HZ, RAMP_SEC)
        safeRamp(colorLpf.Q, BUTTERWORTH_Q, RAMP_SEC)
      } else {
        safeRamp(colorLpf.frequency, LPF_OPEN_HZ, RAMP_SEC)
        safeRamp(colorLpf.Q, BUTTERWORTH_Q, RAMP_SEC)
        safeRamp(colorHpf.frequency, HPF_OPEN_HZ, RAMP_SEC)
        safeRamp(colorHpf.Q, BUTTERWORTH_Q, RAMP_SEC)
      }
    }
  )

  return (
    <OutputProvider>
      <AudioContext value={input}>{props.children}</AudioContext>
    </OutputProvider>
  )
}
