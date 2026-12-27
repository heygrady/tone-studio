import { connect } from '@heygrady/solid-tone/primitives'
import { disposeNode } from '@heygrady/tone-core/nodes'
import * as Tone from 'tone'

export interface Reading {
  /** The highest peak on each side, in dBFS */
  left: number
  right: number
  /** The wave of the left side, from -1 to 1. It is written over at every read */
  wave: Float32Array
}

export interface Meter {
  /** What went through in the last 46 milliseconds. Read once for every frame */
  read: () => Reading
  dispose: () => void
}

/** Measures what goes through a node, without changing it. */
export function createMeter(node: Tone.ToneAudioNode): Meter {
  const analyser = new Tone.Analyser({
    type: 'waveform',
    size: 2048,
    channels: 2,
  })
  const disconnect = connect(node, analyser)
  const peak = (samples: Float32Array) =>
    Tone.gainToDb(samples.reduce((max, x) => Math.max(max, Math.abs(x)), 0))

  return {
    read() {
      const [left, right] = analyser.getValue() as [Float32Array, Float32Array]
      return { left: peak(left), right: peak(right), wave: left }
    },
    dispose() {
      disconnect()
      disposeNode(analyser)
    },
  }
}
