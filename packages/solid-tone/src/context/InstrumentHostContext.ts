import type { InstrumentControl } from '@heygrady/tone-core/nodes'
import { createContext, useContext } from 'solid-js'

/**
 * A parent that plays its child instruments itself, such as `Sound` here or a
 * drum pad in another package.
 *
 * Instruments tell the nearest host when they mount. They stay reachable by ID,
 * but they are not listed under the track, because the host is what the track
 * should play.
 */
export interface InstrumentHost {
  /** Returns the function that removes the instrument again. */
  addInstrument: (instrument: InstrumentControl) => () => void
}

export const InstrumentHostContext = createContext<InstrumentHost | null>(null)

/** The nearest instrument host, or null when there is none. */
export function useInstrumentHost(): InstrumentHost | null {
  return useContext(InstrumentHostContext)
}
