import {
  createAudioEffect,
  useConnect,
  useUpstream,
} from '@heygrady/solid-tone/primitives'
import type { JSX } from '@solidjs/web'
import { createMemo, onCleanup, untrack } from 'solid-js'
import { createSynth } from './createSynth.js'
import type { Instrument } from './Instrument.js'
import { KNOBS, type Knobs, PLAIN_KNOBS } from './knobs.js'
import { type ProfileName, PROFILES } from './profiles/index.js'

export interface SynthProps {
  /** Which sound. It keeps the one it was mounted with */
  profile: ProfileName
  /** Where the knobs are, from 0 to 1 */
  knobs?: Partial<Knobs> | undefined
  /**
   * Puts the instrument on a part, so that it gets MIDI. Returns what takes it
   * off again.
   */
  plug: (instrument: Instrument) => () => void
}

/** An instrument in the live room. Its sound goes to the component around it. */
export function Synth(props: SynthProps): JSX.Element {
  const synth = createSynth(PROFILES[untrack(() => props.profile)])
  onCleanup(() => synth.dispose())
  useConnect(synth.output, useUpstream())

  for (const knob of KNOBS) {
    const position = createMemo(() => props.knobs?.[knob] ?? PLAIN_KNOBS[knob])
    let mounted = false
    createAudioEffect(position, (value) => {
      // It makes no sound yet, so it can start with its knobs in place.
      synth.turn(knob, value, mounted ? undefined : 0)
      mounted = true
    })
  }
  createAudioEffect(
    () => props.plug,
    (plug) => plug(synth)
  )
  return null
}
