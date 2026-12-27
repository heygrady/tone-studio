import type { InstrumentControl } from '@heygrady/tone-core/nodes'
import { createSignal } from 'solid-js'

// Private storage - module-level singletons
const instrumentRegistry = new Map<string, InstrumentControl>()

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
  register: (id: string, control: InstrumentControl): void => {
    if (instrumentRegistry.has(id)) {
      console.warn(`[InstrumentRegistry] Overwriting instrument: ${id}`)
    }
    instrumentRegistry.set(id, control)
    updateVersion()
  },

  /**
   * Unregister an instrument.
   */
  unregister: (id: string): void => {
    instrumentRegistry.delete(id)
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
