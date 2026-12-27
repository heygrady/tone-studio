import { type Accessor, createContext, useContext } from 'solid-js'

export interface RoutingContextValue {
  /** The ID of the track around the calling component */
  trackId: string
}

/**
 * Says which track a component is in. It says nothing about sound: that goes to
 * the component around it, through `AudioContext`.
 *
 * It is defined here, and a track provides it. So a mixer and a sequencer can
 * share a track's ID without knowing each other.
 */
export const RoutingContext = createContext<RoutingContextValue | null>(null)

/** The track around the calling component, or null. */
export function useRouting(): RoutingContextValue | null {
  return useContext(RoutingContext)
}

/** The ID of the track around the calling component, or undefined. */
export function useTrackId(): Accessor<string | undefined> {
  const routing = useRouting()
  return () => routing?.trackId
}
