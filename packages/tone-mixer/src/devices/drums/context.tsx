/**
 * DrumRackContext - how pads reach the rack around them
 *
 * DrumRack provides it so that DrumPad components can:
 * - Register themselves with the parent DrumRack
 * - Receive note routing from the rack
 * - Participate in choke group behavior
 *
 * Domain: Body (The "Instrument")
 */

import { createContext, useContext } from 'solid-js'
import type {
  ChokeGroup,
  DrumPadControl,
  DrumRackControl,
  MidiNote,
} from './types.js'

/**
 * DrumRack context value
 *
 * This context is provided by DrumRack and consumed by DrumPad components
 * to register themselves and receive note routing.
 */
export interface DrumRackContextValue {
  /** Unique identifier for this drum rack */
  rackId: string

  /** Register a pad with the rack */
  registerPad: (
    note: MidiNote,
    padId: string,
    control: DrumPadControl,
    chokeGroup?: ChokeGroup
  ) => void

  /** Unregister a pad from the rack */
  unregisterPad: (note: MidiNote, padId: string) => void

  /** Trigger choke group (stop other pads in the group) */
  triggerChokeGroup: (
    group: ChokeGroup,
    excludePadId: string,
    time?: number
  ) => void

  /** Get the rack control interface */
  getRackControl: () => DrumRackControl
}

/**
 * Context for DrumRack state.
 *
 * DrumRack provides this context so DrumPad children can:
 * - Register themselves for note routing
 * - Trigger choke groups
 * - Access the parent rack
 */
export const DrumRackContext = createContext<DrumRackContextValue | null>(null)

/**
 * Access the drum rack context (optional).
 *
 * Returns null if not inside a DrumRack. This allows:
 * - DrumPad to work both inside and outside DrumRack
 * - Standalone drum pad usage
 *
 * @returns Context value or null if not in a DrumRack
 */
export function useDrumRack(): DrumRackContextValue | null {
  return useContext(DrumRackContext)
}

/**
 * Access the drum rack context (required).
 *
 * Use this when your component REQUIRES being inside a DrumRack.
 *
 * @returns Context value
 * @throws Error if not inside a DrumRack
 */
export function useDrumRackStrict(): DrumRackContextValue {
  const context = useContext(DrumRackContext)
  if (!context) {
    throw new Error('useDrumRackStrict must be used within a DrumRack')
  }
  return context
}
