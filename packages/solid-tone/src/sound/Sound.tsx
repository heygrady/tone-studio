import { registerPlayer } from '@heygrady/tone-core'
import { SoundNode } from '@heygrady/tone-core/nodes'
import type { JSX } from '@solidjs/web'
import { children, Repeat, untrack } from 'solid-js'
import { AudioContext } from '../context/AudioContext.js'
import { InstrumentHostContext } from '../context/InstrumentHostContext.js'
import { RoutingContext } from '../context/RoutingContext.js'
import { createAudioEffect } from '../primitives/createAudioEffect.js'
import { createAudioNode } from '../primitives/createAudioNode.js'
import { registerInstrument } from '../primitives/createInstrument.js'

export interface SoundProps {
  /** The name that `play`, `hold` and `release` use. */
  id: string
  /** A note name such as `'C2'`, or a number in Hz. Default `'C3'`. */
  note?: string | number
  /** Seconds before the sound starts to fade when it is played. Default 0.1. */
  duration?: number
  /** How many copies may overlap. Read once, on mount. Default 4. */
  voices?: number
  /**
   * Draws one copy, and is called once for each. All instruments inside play
   * together, so a sound can have layers.
   */
  children: () => JSX.Element
}

/**
 * A sound that events play by name.
 *
 * Hits may overlap, tie or arrive out of order. When every copy is busy, the
 * oldest fades out in a few milliseconds and plays again. No component renders
 * per hit.
 *
 * @example
 * ```tsx
 * <Sound id="explosion" duration={0.3}>
 *   {() => (
 *     <>
 *       <MembraneSynth fall={{ from: 440, to: 30 }} />
 *       <NoiseSynth noise={{ type: 'pink' }} />
 *     </>
 *   )}
 * </Sound>
 *
 * // In an event handler
 * play('explosion')
 * ```
 */
export function Sound(props: SoundProps): JSX.Element {
  // The node reads the note and the duration from the props at every hit.
  const { instance: sound } = createAudioNode(props, {
    factory: () => new SoundNode(props),
  })
  registerInstrument(() => props.id, sound)

  const Copy = (): JSX.Element => {
    const voice = sound.addVoice()

    return (
      <InstrumentHostContext value={voice}>
        <AudioContext value={voice.input}>{props.children()}</AudioContext>
      </InstrumentHostContext>
    )
  }

  const voices = untrack(() => props.voices ?? 4)
  // The copies connect to this sound's output, not straight to a track.
  const copies = children(() => (
    <RoutingContext value={null}>
      <Repeat count={voices}>{() => <Copy />}</Repeat>
    </RoutingContext>
  ))

  createAudioEffect(
    () => {
      // Mounts the copies first, because a sound that is already held starts
      // when it gets its name.
      copies()
      return props.id
    },
    (id) => registerPlayer(id, sound)
  )

  return <>{copies()}</>
}
