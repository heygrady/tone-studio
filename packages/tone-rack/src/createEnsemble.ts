import { disposeNode, safeRamp } from '@heygrady/tone-core/nodes'
import * as Tone from 'tone'
import type { EnsembleMode } from './engineBudget.js'
import { rightNow } from './rightNow.js'

export interface EnsembleParams {
  readonly rateHz: number
  readonly centerSec: number
  readonly depthSec: number
  readonly cutoffHz: number
  readonly pans: readonly [left: number, center: number, right: number]
  /** Optional fast vibrato shimmer modulation (Solina string ensemble). */
  readonly vibratoHz?: number | undefined
  readonly vibratoDepthSec?: number | undefined
}

/** Authentic preset tuning for `'juno'` and `'solina'` 3-tap BBD ensembles. */
export const ENSEMBLE_PRESETS: Readonly<Record<EnsembleMode, EnsembleParams>> =
  {
    juno: {
      rateHz: 0.55,
      centerSec: 0.006,
      depthSec: 0.0025,
      cutoffHz: 7200,
      pans: [-0.85, 0, 0.85],
    },
    solina: {
      rateHz: 0.6,
      centerSec: 0.0065,
      depthSec: 0.003,
      cutoffHz: 6500,
      pans: [-1, 0, 1],
      vibratoHz: 5.8,
      vibratoDepthSec: 0.0007,
    },
  }

const MAX_DELAY_SEC = 0.05
const TAP_PHASES = [0, 120, 240] as const
const TAP_NORM_GAIN = 1 / 3

export interface Ensemble {
  readonly input: Tone.ToneAudioNode
  readonly output: Tone.ToneAudioNode
  readonly mode: EnsembleMode
  /** Smoothly update wet mix (`0..1`) with equal-power gain clamping. */
  readonly setWet: (wet: number, over?: number) => void
  readonly dispose: () => void
}

function clampDelayBounds(
  centerSec: number,
  depthSec: number,
  vibratoDepthSec = 0
) {
  const safeVibrato = Number.isFinite(vibratoDepthSec)
    ? Math.min(0.001, Math.max(0, vibratoDepthSec))
    : 0
  const safeCenter = Number.isFinite(centerSec)
    ? Math.min(MAX_DELAY_SEC - 0.004, Math.max(0.006, centerSec))
    : 0.006
  // Keep `center - depth - vibrato >= 0.002s` so bipolar LFO modulation never
  // hits zero or negative delay times.
  const maxSafeDepth = Math.max(0, safeCenter - safeVibrato - 0.002)
  const safeDepth = Number.isFinite(depthSec)
    ? Math.min(maxSafeDepth, Math.max(0, depthSec))
    : 0.002
  return { center: safeCenter, depth: safeDepth, vibrato: safeVibrato }
}

/**
 * Fixed O(1) 3-tap stereo modulated BBD ensemble (`'juno'` / `'solina'`).
 *
 * Uses three 120°-phase-offset bipolar LFOs modulating short delay lines
 * panned L/C/R through a warm BBD lowpass filter and normalized `1/3` wet bus
 * so lush stereo width stays at unity headroom regardless of polyphony.
 */
export function createEnsemble(
  mode: EnsembleMode = 'juno',
  initialWet = 1
): Ensemble {
  const preset = ENSEMBLE_PRESETS[mode]
  const bounds = clampDelayBounds(
    preset.centerSec,
    preset.depthSec,
    preset.vibratoDepthSec
  )

  const input = new Tone.Gain(1)
  const toneCut = new Tone.Filter({
    type: 'lowpass',
    frequency: preset.cutoffHz,
    Q: 0.5,
  })
  // Normalize the 3 summed delay taps to unity headroom (prevents +9.5 dB overload).
  const wetBus = new Tone.Gain(TAP_NORM_GAIN)
  const dryGain = new Tone.Gain(1)
  const wetGain = new Tone.Gain(0)
  const output = new Tone.Gain(1)

  input.connect(dryGain)
  dryGain.connect(output)
  input.connect(toneCut)
  wetBus.connect(wetGain)
  wetGain.connect(output)

  const taps: Tone.Delay[] = []
  const panners: Tone.Panner[] = []
  const lfos: Tone.LFO[] = []

  for (let i = 0; i < 3; i++) {
    const delay = new Tone.Delay({
      delayTime: bounds.center,
      maxDelay: MAX_DELAY_SEC,
    })
    const pan = new Tone.Panner(preset.pans[i] ?? 0)
    // Bipolar LFO summed onto `delay.delayTime` (no double-offset jump!).
    const lfo = new Tone.LFO({
      type: 'sine',
      frequency: preset.rateHz,
      phase: TAP_PHASES[i] ?? 0,
      min: -bounds.depth,
      max: bounds.depth,
    }).start()

    lfo.connect(delay.delayTime)
    toneCut.chain(delay, pan, wetBus)
    taps.push(delay)
    panners.push(pan)
    lfos.push(lfo)
  }

  // Optional Solina tri-phase vibrato shimmer LFO summed onto the delay lines.
  let shimmerLfo: Tone.LFO | undefined
  if (preset.vibratoHz !== undefined && bounds.vibrato > 0) {
    shimmerLfo = new Tone.LFO({
      type: 'sine',
      frequency: preset.vibratoHz,
      min: -bounds.vibrato,
      max: bounds.vibrato,
    }).start()
    for (const delay of taps) {
      shimmerLfo.connect(delay.delayTime)
    }
  }

  const applyWet = (rawWet: number, over: number) => {
    const wet = Number.isFinite(rawWet) ? Math.min(1, Math.max(0, rawWet)) : 0
    const angle = wet * Math.PI * 0.5
    const now = rightNow()
    safeRamp(dryGain.gain, Math.cos(angle), over, now)
    safeRamp(wetGain.gain, Math.sin(angle), over, now)
  }
  applyWet(initialWet, initialWet > 0 ? 0.05 : 0)

  return {
    input,
    output,
    mode,
    setWet(wet, over = 0.05) {
      applyWet(wet, over)
    },
    dispose() {
      for (const lfo of lfos) disposeNode(lfo)
      if (shimmerLfo !== undefined) disposeNode(shimmerLfo)
      for (const delay of taps) disposeNode(delay)
      for (const pan of panners) disposeNode(pan)
      for (const node of [input, toneCut, wetBus, dryGain, wetGain, output]) {
        disposeNode(node)
      }
    },
  }
}
