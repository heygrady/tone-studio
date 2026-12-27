import {
  connect,
  createAudioEffect,
  createAudioNode,
} from '@heygrady/solid-tone/primitives'
import { disposeNode, safeRamp } from '@heygrady/tone-core/nodes'
import type { JSX } from '@solidjs/web'
import { onCleanup } from 'solid-js'
import * as Tone from 'tone'

export interface DuckerProps {
  /** How far it pushes the sound down, in dB. 0 is not at all */
  depth: number
  /**
   * What pushes: a signal that goes from 0 to 1 and back, such as the trigger of
   * a drum machine
   */
  by?: Tone.ToneAudioNode | undefined
  children?: JSX.Element
}

/**
 * Pushes what is inside it down for a moment, with every kick. So the kick has
 * room, and the sound seems to breathe.
 */
export function Ducker(props: DuckerProps): JSX.Element {
  const { instance, Provider } = createAudioNode(
    {},
    { factory: () => new Tone.Gain(1) }
  )
  const amount = new Tone.Gain(0)
  onCleanup(() => disposeNode(amount))
  // Web Audio adds this to the 1 of the gain.
  amount.connect(instance.gain)

  createAudioEffect(
    () => props.depth,
    (depth) => safeRamp(amount.gain, Tone.dbToGain(-depth) - 1, 0.05)
  )
  createAudioEffect(
    () => props.by,
    (by) => by && connect(by, amount)
  )
  return <Provider>{props.children}</Provider>
}
