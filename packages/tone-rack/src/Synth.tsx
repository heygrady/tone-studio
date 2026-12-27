import type { JSX } from '@solidjs/web'
import { untrack } from 'solid-js'
import { createSynth } from './createSynth.js'
import { type SynthName, SYNTHS } from './profiles/index.js'
import { type InstrumentProps, useInstrument } from './useInstrument.js'

export interface SynthProps extends InstrumentProps {
  /** Which sound. It keeps the one it was mounted with */
  profile: SynthName
}

/** A synth in the live room. */
export function Synth(props: SynthProps): JSX.Element {
  useInstrument(createSynth(SYNTHS[untrack(() => props.profile)]), props)
  return null
}
