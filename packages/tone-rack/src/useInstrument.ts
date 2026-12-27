import {
  createAudioEffect,
  useConnect,
  useUpstream,
} from '@heygrady/solid-tone/primitives'
import { createMemo, onCleanup } from 'solid-js'
import type { Instrument } from './Instrument.js'
import { KNOBS, type Knobs, PLAIN_KNOBS } from './knobs.js'

export interface InstrumentProps {
  /** Where the knobs are, from 0 to 1 */
  knobs?: Partial<Knobs> | undefined
  /**
   * Puts the instrument on a part, so that it gets MIDI. Returns what takes it
   * off again.
   */
  plug: (instrument: Instrument) => () => void
}

/**
 * Puts an instrument in the live room for as long as the calling component
 * lives. Its sound goes to the component around it.
 */
export function useInstrument(
  instrument: Instrument,
  props: InstrumentProps
): void {
  onCleanup(() => instrument.dispose())
  useConnect(instrument.output, useUpstream())

  for (const knob of KNOBS) {
    const position = createMemo(() => props.knobs?.[knob] ?? PLAIN_KNOBS[knob])
    let mounted = false
    createAudioEffect(position, (value) => {
      // It makes no sound yet, so it can start with its knobs in place.
      instrument.turn(knob, value, mounted ? undefined : 0)
      mounted = true
    })
  }
  createAudioEffect(
    () => props.plug,
    (plug) => plug(instrument)
  )
}
