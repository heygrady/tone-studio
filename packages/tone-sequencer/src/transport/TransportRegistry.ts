import type { SourceControl } from '@heygrady/tone-core/nodes'
import { createSignal } from 'solid-js'

// Private storage - module-level singletons
const eventRegistry = new Map<string, SourceControl>()

// Track association - maps node ID to track ID
const nodeToTrack = new Map<string, string>()

// Reactive version for triggering memo updates
const [registryVersion, setRegistryVersion] = createSignal(0)

const updateVersion = () => {
  setRegistryVersion((v) => v + 1)
}

/**
 * TransportRegistry manages scheduled events and transport-synced logic.
 */
export const TransportRegistry = {
  /**
   * Register a scheduled event control interface.
   * Useful for Loops, Arpeggiators, and other timed events.
   */
  register: (id: string, control: SourceControl, trackId?: string): void => {
    if (eventRegistry.has(id)) {
      console.warn(`[TransportRegistry] Overwriting event: ${id}`)
    }
    eventRegistry.set(id, control)
    if (trackId) {
      nodeToTrack.set(id, trackId)
    }
    updateVersion()
  },

  /**
   * Unregister an event.
   */
  unregister: (id: string): void => {
    eventRegistry.delete(id)
    nodeToTrack.delete(id)
    updateVersion()
  },

  /**
   * Get an event's control interface.
   */
  get: <T extends SourceControl = SourceControl>(id: string): T | undefined => {
    return eventRegistry.get(id) as T | undefined
  },

  /**
   * Check if an event exists.
   */
  has: (id: string): boolean => {
    registryVersion() // Establish reactivity
    return eventRegistry.has(id)
  },

  /**
   * Get all events.
   */
  getAll: (): Map<string, SourceControl> => {
    registryVersion() // Establish reactivity
    return new Map(eventRegistry)
  },

  /**
   * Get events for a specific track.
   */
  getForTrack: (trackId: string): Map<string, SourceControl> => {
    registryVersion() // Establish reactivity
    const result = new Map<string, SourceControl>()
    for (const [id, control] of eventRegistry) {
      if (nodeToTrack.get(id) === trackId) {
        result.set(id, control)
      }
    }
    return result
  },

  /**
   * Get the track ID for a given event.
   */
  getTrackForNode: (nodeId: string): string | undefined => {
    registryVersion() // Establish reactivity
    return nodeToTrack.get(nodeId)
  },

  /**
   * Get all registered event IDs.
   */
  getIds: (): string[] => {
    registryVersion() // Establish reactivity
    return Array.from(eventRegistry.keys())
  },

  /**
   * Reactive signal for registry changes.
   */
  getVersion: (): number => registryVersion(),

  /**
   * Clear the registry.
   */
  clear: (): void => {
    eventRegistry.clear()
    nodeToTrack.clear()
    updateVersion()
  },

  /**
   * Get count of registered events.
   */
  size: () => {
    registryVersion() // Establish reactivity
    return eventRegistry.size
  },

  /**
   * Get count of event associations.
   */
  getAssociationsCount: () => {
    registryVersion() // Establish reactivity
    return nodeToTrack.size
  },
}
