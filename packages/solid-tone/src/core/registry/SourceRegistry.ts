import type { SourceControl } from '@heygrady/tone-core/nodes'
import { createSignal } from 'solid-js'

// Private storage - module-level singletons
const sourceRegistry = new Map<string, SourceControl>()

// Track association - maps node ID to track ID
const nodeToTrack = new Map<string, string>()

// Reactive version for triggering memo updates
const [registryVersion, setRegistryVersion] = createSignal(0)

const updateVersion = () => {
  setRegistryVersion((v) => v + 1)
}

/**
 * SourceRegistry manages audio source nodes (Oscillators, Players, etc.).
 */
export const SourceRegistry = {
  /**
   * Register a source control interface.
   */
  register: (id: string, control: SourceControl, trackId?: string): void => {
    if (sourceRegistry.has(id)) {
      console.warn(`[SourceRegistry] Overwriting source: ${id}`)
    }
    sourceRegistry.set(id, control)
    if (trackId) {
      nodeToTrack.set(id, trackId)
    }
    updateVersion()
  },

  /**
   * Unregister a source.
   */
  unregister: (id: string): void => {
    sourceRegistry.delete(id)
    nodeToTrack.delete(id)
    updateVersion()
  },

  /**
   * Get a source's control interface.
   */
  get: <T extends SourceControl = SourceControl>(id: string): T | undefined => {
    return sourceRegistry.get(id) as T | undefined
  },

  /**
   * Check if a source exists.
   */
  has: (id: string): boolean => {
    registryVersion() // Establish reactivity
    return sourceRegistry.has(id)
  },

  /**
   * Get all sources.
   */
  getAll: (): Map<string, SourceControl> => {
    registryVersion() // Establish reactivity
    return new Map(sourceRegistry)
  },

  /**
   * Get sources for a specific track.
   */
  getForTrack: (trackId: string): Map<string, SourceControl> => {
    registryVersion() // Establish reactivity
    const result = new Map<string, SourceControl>()
    for (const [id, control] of sourceRegistry) {
      if (nodeToTrack.get(id) === trackId) {
        result.set(id, control)
      }
    }
    return result
  },

  /**
   * Get the track ID for a given source.
   */
  getTrackForNode: (nodeId: string): string | undefined => {
    registryVersion() // Establish reactivity
    return nodeToTrack.get(nodeId)
  },

  /**
   * Get all registered source IDs.
   */
  getIds: (): string[] => {
    registryVersion() // Establish reactivity
    return Array.from(sourceRegistry.keys())
  },

  /**
   * Reactive signal for registry changes.
   */
  getVersion: (): number => registryVersion(),

  /**
   * Clear the registry.
   */
  clear: (): void => {
    sourceRegistry.clear()
    nodeToTrack.clear()
    updateVersion()
  },

  /**
   * Get count of registered sources.
   */
  size: () => {
    registryVersion() // Establish reactivity
    return sourceRegistry.size
  },

  /**
   * Get count of source associations.
   */
  getAssociationsCount: () => {
    registryVersion() // Establish reactivity
    return nodeToTrack.size
  },
}
