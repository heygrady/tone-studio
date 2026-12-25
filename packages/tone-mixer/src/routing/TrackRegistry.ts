import { createSignal } from 'solid-js'

/** What a mounted track lets other code change. */
export interface TrackControl {
  setVolume: (db: number) => void
  setPan: (pan: number) => void
  setMute: (muted: boolean) => void
  setSolo: (solo: boolean) => void
  /** Mute/unmute by ramping volume to avoid audible clicks. */
  safeMute: (muted: boolean, targetVolume: number) => void
  dispose: () => void
}

// Private storage - module-level singletons
const trackRegistry = new Map<string, TrackControl>()

// Reactive version for triggering memo updates
const [registryVersion, setRegistryVersion] = createSignal(0)

const updateVersion = () => {
  setRegistryVersion((v) => v + 1)
}

/**
 * TrackRegistry manages track/channel controls (Volume, Pan, Mute, Solo).
 */
export const TrackRegistry = {
  /**
   * Register a track control interface.
   */
  register: (id: string, control: TrackControl): void => {
    if (trackRegistry.has(id)) {
      console.warn(`[TrackRegistry] Overwriting track: ${id}`)
    }
    trackRegistry.set(id, control)
    updateVersion()
  },

  /**
   * Unregister a track.
   */
  unregister: (id: string): void => {
    trackRegistry.delete(id)
    updateVersion()
  },

  /**
   * Get a track's control interface.
   */
  get: <T extends TrackControl = TrackControl>(id: string): T | undefined => {
    return trackRegistry.get(id) as T | undefined
  },

  /**
   * Check if a track exists.
   */
  has: (id: string): boolean => {
    registryVersion() // Establish reactivity
    return trackRegistry.has(id)
  },

  /**
   * Get all tracks.
   */
  getAll: (): Map<string, TrackControl> => {
    registryVersion() // Establish reactivity
    return new Map(trackRegistry)
  },

  /**
   * Get all registered track IDs.
   */
  getIds: (): string[] => {
    registryVersion() // Establish reactivity
    return Array.from(trackRegistry.keys())
  },

  /**
   * Reactive signal for registry changes.
   */
  getVersion: (): number => registryVersion(),

  /**
   * Clear the registry.
   */
  clear: (): void => {
    trackRegistry.clear()
    updateVersion()
  },

  /**
   * Get count of registered tracks.
   */
  size: () => {
    registryVersion() // Establish reactivity
    return trackRegistry.size
  },
}
