import type { SourceControl } from '@heygrady/tone-core/nodes'
import { createSignal } from 'solid-js'

// Private storage - module-level singletons
const sourceRegistry = new Map<string, SourceControl>()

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
  register: (id: string, control: SourceControl): void => {
    if (sourceRegistry.has(id)) {
      console.warn(`[SourceRegistry] Overwriting source: ${id}`)
    }
    sourceRegistry.set(id, control)
    updateVersion()
  },

  /**
   * Unregister a source.
   */
  unregister: (id: string): void => {
    sourceRegistry.delete(id)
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
    updateVersion()
  },

  /**
   * Get count of registered sources.
   */
  size: () => {
    registryVersion() // Establish reactivity
    return sourceRegistry.size
  },
}
