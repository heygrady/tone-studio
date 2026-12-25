/**
 * Destination - Master Output Wrapper
 *
 * Connects all children to the master output (Tone.Destination).
 * Should be first child inside AudioRoot for real-time audio.
 */

import type { JSX } from '@solidjs/web'
import * as Tone from 'tone'
import { AudioContext } from '../context/AudioContext.js'

export interface DestinationProps {
  children: JSX.Element
}

/**
 * Connects all children to master output (Tone.Destination).
 * Should be the first child inside AudioRoot for real-time audio.
 *
 * @example
 * ```tsx
 * <AudioRoot store={store}>
 *   <Destination>
 *     <Synth id="lead" />
 *   </Destination>
 * </AudioRoot>
 * ```
 */
export function Destination(props: DestinationProps): JSX.Element {
  const master = Tone.getDestination()

  return <AudioContext value={master}>{props.children}</AudioContext>
}
