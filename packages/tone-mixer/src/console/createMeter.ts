import { connect } from '@heygrady/solid-tone/primitives'
import { disposeNode } from '@heygrady/tone-core/nodes'
import * as Tone from 'tone'

export interface Meter {
  /** The highest peak of the last 23 milliseconds, left and right, in dBFS */
  read: () => [left: number, right: number]
  dispose: () => void
}

/** Measures what goes through a node. Read it once for every frame you draw. */
export function createMeter(node: Tone.ToneAudioNode): Meter {
  const analyser = new Tone.Analyser({
    type: 'waveform',
    size: 1024,
    channels: 2,
  })
  const disconnect = connect(node, analyser)
  const peak = (samples: Float32Array | undefined) =>
    Tone.gainToDb(
      samples?.reduce((max, x) => Math.max(max, Math.abs(x)), 0) ?? 0
    )

  return {
    read() {
      const [left, right] = analyser.getValue() as Float32Array[]
      return [peak(left), peak(right)]
    },
    dispose() {
      disconnect()
      disposeNode(analyser)
    },
  }
}
