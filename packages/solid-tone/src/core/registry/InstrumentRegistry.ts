import type { InstrumentControl } from '@heygrady/tone-core/nodes'
import { createSignal } from 'solid-js'

// Private storage - module-level singletons
const instrumentRegistry = new Map<string, InstrumentControl>()

// Track association - maps node ID to track ID
const nodeToTrack = new Map<string, string>()

// Reactive version for triggering memo updates
const [registryVersion, setRegistryVersion] = createSignal(0)

const updateVersion = () => {
  setRegistryVersion((v) => v + 1)
}

/**
 * InstrumentRegistry manages MIDI-controllable instruments.
 */
export const InstrumentRegistry = {
  /**
   * Register an instrument control interface.
   */
  register: (
    id: string,
    control: InstrumentControl,
    trackId?: string
  ): void => {
    if (instrumentRegistry.has(id)) {
      console.warn(`[InstrumentRegistry] Overwriting instrument: ${id}`)
    }
    instrumentRegistry.set(id, control)
    if (trackId) {
      nodeToTrack.set(id, trackId)
    }
    updateVersion()
  },

  /**
   * Unregister an instrument.
   */
  unregister: (id: string): void => {
    instrumentRegistry.delete(id)
    nodeToTrack.delete(id)
    updateVersion()
  },

  /**
   * Get an instrument's control interface.
   */
  get: (id: string): InstrumentControl | undefined => {
    return instrumentRegistry.get(id)
  },

  /**
   * Check if an instrument exists.
   */
  has: (id: string): boolean => {
    registryVersion() // Establish reactivity
    return instrumentRegistry.has(id)
  },

  /**
   * Get all instruments.
   */
  getAll: (): Map<string, InstrumentControl> => {
    registryVersion() // Establish reactivity
    return new Map(instrumentRegistry)
  },

  /**
   * Get instruments for a specific track.
   */
  getForTrack: (trackId: string): Map<string, InstrumentControl> => {
    registryVersion() // Establish reactivity
    const result = new Map<string, InstrumentControl>()
    for (const [id, control] of instrumentRegistry) {
      if (nodeToTrack.get(id) === trackId) {
        result.set(id, control)
      }
    }
    return result
  },

  /**
   * Get the track ID for a given instrument.
   */
  getTrackForNode: (nodeId: string): string | undefined => {
    registryVersion() // Establish reactivity
    return nodeToTrack.get(nodeId)
  },

  /**
   * Get count of instruments associated with a track.
   */
  getAssociationsCount: () => {
    registryVersion() // Establish reactivity
    return nodeToTrack.size
  },

  /**
   * Get all registered instrument IDs.
   */
  getIds: (): string[] => {
    registryVersion() // Establish reactivity
    return Array.from(instrumentRegistry.keys())
  },

  /**
   * Reactive signal for registry changes.
   */
  getVersion: (): number => registryVersion(),

  /**
   * Clear the registry.
   */
  clear: (): void => {
    instrumentRegistry.clear()
    nodeToTrack.clear()
    updateVersion()
  },

  /**
   * Get count of registered instruments.
   */
  size: () => {
    registryVersion() // Establish reactivity
    return instrumentRegistry.size
  },
}
