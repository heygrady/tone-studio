/**
 * DrumRack - Container for Drum Pads with Note Routing
 *
 * DrumRack is a container instrument that routes MIDI notes to individual
 * DrumPad children. It manages choke groups (mutual exclusion) and provides
 * a unified control interface via the InstrumentRegistry.
 *
 * Signal Flow:
 * ```
 * MIDI Note → DrumRack → DrumPad → Sampler → Effects → Track
 *                ↓
 *           Choke Group Logic
 * ```
 *
 * Domain: Body (The "Instrument")
 */

import {
  createAudioNode,
  registerInstrument,
} from '@heygrady/solid-tone/primitives'
import { safeRamp } from '@heygrady/tone-core/nodes'
import type { JSX } from '@solidjs/web'
import { createUniqueId, onCleanup } from 'solid-js'
import * as Tone from 'tone'
import { DrumRackContext, type DrumRackContextValue } from './context.js'
import type {
  ChokeGroup,
  DrumPadControl,
  DrumRackControl,
  DrumRackProps,
  MidiNote,
} from './types.js'
import { normalizeNote } from './types.js'

/**
 * DrumRack - Container for drum pads with note routing and choke groups
 *
 * Routes incoming MIDI notes to the appropriate DrumPad child based on
 * note mapping. Manages choke groups so that pads in the same group
 * will stop each other when triggered.
 *
 * @example Basic drum kit
 * ```tsx
 * <DrumRack id="kit">
 *   <DrumPad note="C1" name="Kick">
 *     <Sampler id="kick" urls={{ C1: "kick.wav" }} />
 *   </DrumPad>
 *   <DrumPad note="D1" name="Snare">
 *     <Sampler id="snare" urls={{ D1: "snare.wav" }} />
 *   </DrumPad>
 * </DrumRack>
 * ```
 *
 * @example With choke groups (hi-hats)
 * ```tsx
 * <DrumRack id="kit">
 *   <DrumPad note="F#1" name="Closed Hat" chokeGroup={1}>
 *     <Sampler id="hat-closed" urls={{ "F#1": "hat-closed.wav" }} />
 *   </DrumPad>
 *   <DrumPad note="A#1" name="Open Hat" chokeGroup={1}>
 *     <Sampler id="hat-open" urls={{ "A#1": "hat-open.wav" }} />
 *   </DrumPad>
 * </DrumRack>
 * ```
 */
export function DrumRack(props: DrumRackProps): JSX.Element {
  const generatedId = createUniqueId()

  const rackId = () => props.id ?? `drum-rack-${generatedId}`

  // Pad registry: normalized note → (padId → control)
  const padsByNote = new Map<string, Map<string, DrumPadControl>>()

  // Choke group registry: group → set of padIds
  const chokeGroups = new Map<ChokeGroup, Set<string>>()

  // Pad to note mapping for reverse lookup
  const padToNote = new Map<string, string>()

  // Pad to choke group mapping
  const padToChokeGroup = new Map<string, ChokeGroup>()

  /**
   * Register a pad with the rack
   */
  const registerPad = (
    note: MidiNote,
    padId: string,
    control: DrumPadControl,
    chokeGroup?: ChokeGroup
  ): void => {
    const normalizedNote = normalizeNote(note)

    // Add to note → pads map
    if (!padsByNote.has(normalizedNote)) {
      padsByNote.set(normalizedNote, new Map())
    }
    padsByNote.get(normalizedNote)?.set(padId, control)

    // Track note for this pad
    padToNote.set(padId, normalizedNote)

    // Track choke group
    if (chokeGroup !== undefined) {
      if (!chokeGroups.has(chokeGroup)) {
        chokeGroups.set(chokeGroup, new Set())
      }
      chokeGroups.get(chokeGroup)?.add(padId)
      padToChokeGroup.set(padId, chokeGroup)
    }
  }

  /**
   * Unregister a pad from the rack
   */
  const unregisterPad = (note: MidiNote, padId: string): void => {
    const normalizedNote = normalizeNote(note)

    // Remove from note → pads map
    const padsForNote = padsByNote.get(normalizedNote)
    if (padsForNote) {
      padsForNote.delete(padId)
      if (padsForNote.size === 0) {
        padsByNote.delete(normalizedNote)
      }
    }

    // Remove from choke group
    const chokeGroup = padToChokeGroup.get(padId)
    if (chokeGroup !== undefined) {
      const group = chokeGroups.get(chokeGroup)
      if (group) {
        group.delete(padId)
        if (group.size === 0) {
          chokeGroups.delete(chokeGroup)
        }
      }
      padToChokeGroup.delete(padId)
    }

    // Remove note mapping
    padToNote.delete(padId)
  }

  /**
   * Trigger choke group - stop all other pads in the group
   */
  const triggerChokeGroup = (
    group: ChokeGroup,
    excludePadId: string,
    time?: number
  ): void => {
    const groupPads = chokeGroups.get(group)
    if (!groupPads) return

    for (const padId of groupPads) {
      if (padId === excludePadId) continue

      // Find the pad control
      const note = padToNote.get(padId)
      if (note) {
        const padsForNote = padsByNote.get(note)
        const control = padsForNote?.get(padId)
        if (control) {
          control.choke(time)
        }
      }
    }
  }

  /**
   * Get all pads as a flat map
   */
  const getAllPads = (): Map<string, DrumPadControl> => {
    const result = new Map<string, DrumPadControl>()
    for (const [, padsForNote] of padsByNote) {
      for (const [padId, control] of padsForNote) {
        result.set(padId, control)
      }
    }
    return result
  }

  /**
   * Get pad by MIDI note
   */
  const getPadByNote = (note: MidiNote): DrumPadControl | undefined => {
    const normalizedNote = normalizeNote(note)
    const padsForNote = padsByNote.get(normalizedNote)
    if (!padsForNote || padsForNote.size === 0) return undefined
    // Return first pad for this note
    return padsForNote.values().next().value
  }

  /**
   * Get all pads in a choke group
   */
  const getPadsByChokeGroup = (group: ChokeGroup): DrumPadControl[] => {
    const groupPads = chokeGroups.get(group)
    if (!groupPads) return []

    const result: DrumPadControl[] = []
    for (const padId of groupPads) {
      const note = padToNote.get(padId)
      if (note) {
        const padsForNote = padsByNote.get(note)
        const control = padsForNote?.get(padId)
        if (control) {
          result.push(control)
        }
      }
    }
    return result
  }

  // Create the rack control interface
  const rackControl: DrumRackControl = {
    trigger: (
      note: MidiNote,
      velocity?: number,
      duration?: string | number,
      time?: number
    ): void => {
      const pad = getPadByNote(note)
      if (pad) {
        pad.trigger(velocity, duration, time)
      }
    },

    stop: (note: MidiNote, time?: number): void => {
      const pad = getPadByNote(note)
      if (pad) {
        pad.stop(time)
      }
    },

    stopAll: (time?: number): void => {
      for (const [, padsForNote] of padsByNote) {
        for (const [, control] of padsForNote) {
          control.stop(time)
        }
      }
    },

    getPads: getAllPads,
    getPadByNote,
    getPadsByChokeGroup,

    dispose: (): void => {
      // Clear all registries
      padsByNote.clear()
      chokeGroups.clear()
      padToNote.clear()
      padToChokeGroup.clear()
    },
  }

  // Create context value
  const contextValue: DrumRackContextValue = {
    get rackId() {
      return rackId()
    },
    registerPad,
    unregisterPad,
    triggerChokeGroup,
    getRackControl: () => rackControl,
  }

  // Create a gain node for the rack's output
  const { Provider } = createAudioNode(props, {
    factory: () => new Tone.Gain(1),
    sync: (node, values) => {
      if (values.volume !== undefined) {
        // Convert dB to gain and use safeRamp for smooth transitions
        safeRamp(node.gain, Tone.dbToGain(values.volume), 0.1)
      }
    },
  })

  // Register with InstrumentRegistry
  // We register as an instrument since DrumRack can receive MIDI notes
  registerInstrument(rackId, {
    triggerAttack: (
      note: string | number,
      time?: number,
      velocity?: number
    ) => {
      rackControl.trigger(
        note,
        velocity ? velocity * 127 : 100,
        undefined,
        time
      )
    },
    triggerRelease: (_note: string | number, time?: number) => {
      rackControl.stopAll(time)
    },
    triggerAttackRelease: (
      note: string | number,
      duration: string | number,
      time?: number,
      velocity?: number
    ) => {
      rackControl.trigger(note, velocity ? velocity * 127 : 100, duration, time)
    },
    releaseAll: (time?: number) => {
      rackControl.stopAll(time)
    },
    setNote: () => {
      // No-op for drums
    },
    setParam: () => {
      // No-op for drums
    },
    getParam: () => undefined,
    dispose: () => {
      rackControl.dispose()
    },
  })

  // Cleanup
  onCleanup(() => rackControl.dispose())

  return (
    <DrumRackContext value={contextValue}>
      <Provider>{props.children}</Provider>
    </DrumRackContext>
  )
}
