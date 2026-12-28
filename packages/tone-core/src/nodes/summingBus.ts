import * as Tone from 'tone'
import { disposeNode } from './disposeNode.js'
import { rightNow } from './rightNow.js'
import { safeRamp } from './safeRamp.js'

/** Gain-staging law used when summing `N` parallel taps into one bus. */
export type SummingLaw = 'coherent' | 'uncorrelated'

export interface SummingBusOptions {
  /** Number of signals summed into this bus (clamped to `>= 1`). */
  readonly taps: number
  /**
   * - `'coherent'` (default): `1 / taps` — guarantees `<= 0 dB` peak even when
   *   all taps are perfectly in phase.
   * - `'uncorrelated'`: `1 / Math.sqrt(taps)` — maintains equal RMS power for
   *   uncorrelated/decorrelated signals.
   */
  readonly law?: SummingLaw | undefined
}

export interface SummingBus {
  readonly input: Tone.Gain
  readonly output: Tone.Gain
  readonly trimGain: number
  readonly dispose: () => void
}

/** Compute the unity-headroom linear trim gain for `taps` summed inputs. */
export function summingTrimGain(
  taps: number,
  law: SummingLaw = 'coherent'
): number {
  const safeTaps = Number.isFinite(taps) ? Math.max(1, Math.floor(taps)) : 1
  return law === 'uncorrelated' ? 1 / Math.sqrt(safeTaps) : 1 / safeTaps
}

/**
 * Gain-staged summing bus enforcing explicit unity-headroom trim for `N`
 * parallel signals (`1 / N` coherent or `1 / sqrt(N)` uncorrelated).
 */
export function createSummingBus(options: SummingBusOptions): SummingBus {
  const trimGain = summingTrimGain(options.taps, options.law)
  const bus = new Tone.Gain(trimGain)
  return {
    input: bus,
    output: bus,
    trimGain,
    dispose() {
      disposeNode(bus)
    },
  }
}

export interface ParallelBlendOptions {
  /** Initial wet mix (`0..1`). Default `0`. */
  readonly initialWet?: number | undefined
  /** De-zippering ramp time used on startup and default `setWet`, in seconds. Default `0.05`. */
  readonly rampSec?: number | undefined
}

export interface ParallelBlend {
  /** Main input feeding both the dry path and `wetSend`. */
  readonly input: Tone.Gain
  /** Feed this into your parallel wet effect chain. */
  readonly wetSend: Tone.Gain
  /** Connect the output of your parallel wet effect chain here. */
  readonly wetReturn: Tone.Gain
  /** Summed equal-power dry/wet output. */
  readonly output: Tone.Gain
  /** Smoothly update wet mix (`0..1`) with equal-power `cos`/`sin` gains. */
  readonly setWet: (wet: number, over?: number) => void
  readonly dispose: () => void
}

const clampWet = (value: number): number =>
  Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : 0

/**
 * Equal-power parallel dry/wet blender (`cos(theta)` / `sin(theta)`) with
 * mandatory de-zippering ramp so lazy-allocated FX branches never click or pop.
 */
export function createParallelBlend(
  options: ParallelBlendOptions = {}
): ParallelBlend {
  const defaultRamp = Math.max(0, options.rampSec ?? 0.05)
  const initialWet = clampWet(options.initialWet ?? 0)

  const input = new Tone.Gain(1)
  const wetSend = new Tone.Gain(1)
  const wetReturn = new Tone.Gain(1)
  const dryGain = new Tone.Gain(1)
  const wetGain = new Tone.Gain(0)
  const output = new Tone.Gain(1)

  input.connect(dryGain)
  dryGain.connect(output)
  input.connect(wetSend)
  wetReturn.connect(wetGain)
  wetGain.connect(output)

  const applyWet = (rawWet: number, over: number) => {
    const wet = clampWet(rawWet)
    const angle = wet * Math.PI * 0.5
    const now = rightNow()
    safeRamp(dryGain.gain, Math.cos(angle), over, now)
    safeRamp(wetGain.gain, Math.sin(angle), over, now)
  }

  applyWet(initialWet, initialWet > 0 ? defaultRamp : 0)

  return {
    input,
    wetSend,
    wetReturn,
    output,
    setWet(wet, over = defaultRamp) {
      applyWet(wet, over)
    },
    dispose() {
      for (const node of [
        input,
        wetSend,
        wetReturn,
        dryGain,
        wetGain,
        output,
      ]) {
        disposeNode(node)
      }
    },
  }
}
