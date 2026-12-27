import { createAudioEffect } from '@heygrady/solid-tone/primitives'
import type { JSX } from '@solidjs/web'
import { untrack } from 'solid-js'
import type { ToneAudioNode } from 'tone'
import { createDrumMachine } from './createDrumMachine.js'
import { DRUM_MACHINES, type DrumMachineName } from './profiles/index.js'
import { type InstrumentProps, useInstrument } from './useInstrument.js'

export interface DrumMachineProps extends InstrumentProps {
  /** Which kit. It keeps the one it was mounted with */
  profile: DrumMachineName
  /**
   * Gets the output that goes up and down with the kick, for a ducker. Returns
   * what takes it away again.
   */
  trigger?: ((node: ToneAudioNode) => () => void) | undefined
}

/** A drum machine in the live room. */
export function DrumMachine(props: DrumMachineProps): JSX.Element {
  const machine = createDrumMachine(DRUM_MACHINES[untrack(() => props.profile)])
  useInstrument(machine, props)
  createAudioEffect(
    () => props.trigger,
    (give) => give?.(machine.trigger)
  )
  return null
}
