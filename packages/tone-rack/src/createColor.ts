import { disposeNode, safeRamp } from '@heygrady/tone-core/nodes'
import * as Tone from 'tone'
import { rightNow } from './rightNow.js'

/** How hard the knob pushes the sound into the shaper, in dB: clean to rough. */
const REACH = [-12, 15] as const
/** About how strong the sound is there on average, from 0 to 1. */
const USUAL_LEVEL = 0.25
/** What the shaper can take. More than its input would be cut off. */
const HEADROOM = 16
const CURVE_SAMPLES = 8193

/** Precomputed immutable tanh curve shared across all `createColor()` instances. */
const SHARED_TANH_CURVE = (() => {
  const curve = new Float32Array(CURVE_SAMPLES)
  const half = (CURVE_SAMPLES - 1) / 2
  for (let i = 0; i < CURVE_SAMPLES; i++) {
    const x = (i - half) / half
    curve[i] = Math.tanh(x * HEADROOM)
  }
  return curve
})()

export interface Color {
  input: Tone.ToneAudioNode
  output: Tone.ToneAudioNode
  /** From 0, clean, to 1, rough */
  turn: (value: number, over: number) => void
  dispose: () => void
}

/** The knob `color`: pushes a sound until it gets rough, but not louder. */
export function createColor(): Color {
  const push = new Tone.Gain(1)
  const shaper = new Tone.WaveShaper(SHARED_TANH_CURVE)
  const pull = new Tone.Gain(1)
  push.chain(shaper, pull)

  return {
    input: push,
    output: pull,
    turn(value, over) {
      const [clean, rough] = REACH
      const pushed = Tone.dbToGain(clean + value * (rough - clean))
      safeRamp(push.gain, pushed / HEADROOM, over, rightNow())
      // Takes back what the push adds, so that the knob is not a volume.
      const back = USUAL_LEVEL / Math.tanh(pushed * USUAL_LEVEL)
      safeRamp(pull.gain, back, over, rightNow())
    },
    dispose() {
      for (const node of [push, shaper, pull]) disposeNode(node)
    },
  }
}
