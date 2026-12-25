/**
 * RoutingContext - Enhanced routing context for Track components
 *
 * Provides the track ID and both input/output nodes to children.
 * This enables child components to:
 * 1. Connect to the track's input (for DeviceChain first effect)
 * 2. Connect to the track's output (for DeviceChain last effect)
 * 3. Query their parent track ID (for registry operations)
 *
 * Key architectural decision: RoutingContext is ONLY provided by Track.
 * Bus components use AudioContext directly - they don't create track associations.
 *
 * The inputNode/outputNode distinction supports the "Chain" metaphor:
 * Track → DeviceChain → ChannelStrip
 *
 * - inputNode: Where DeviceChain connects its first effect (pre-fader, pre-FX)
 * - outputNode: Where DeviceChain connects its last effect (to the channel/fader)
 */

import { type Accessor, createContext, useContext } from 'solid-js'
import type { ToneAudioNode } from 'tone'

/**
 * Value provided by RoutingContext
 */
export interface RoutingContextValue {
  /** The track ID (from Track's id prop) */
  trackId: string

  /**
   * The input node - where the DeviceChain connects its first effect.
   * This is the "jack on the wall" at the start of the track.
   * Usually a Tone.Gain node at the very beginning of the track.
   */
  inputNode: ToneAudioNode

  /**
   * The output node - where the DeviceChain connects its last effect.
   * This is the "jack" that leads to the channel fader.
   * Usually the Tone.Channel input.
   */
  outputNode: ToneAudioNode
}

/**
 * Context for Track routing.
 *
 * Track provides this context so children can:
 * - Connect to the track's input (via inputNode) for DeviceChain start
 * - Connect to the track's output (via outputNode) for DeviceChain end
 * - Know which track they belong to (via trackId)
 */
export const RoutingContext = createContext<RoutingContextValue | null>(null)

/**
 * Get routing context from parent Track.
 *
 * Returns null if not inside a Track. This allows:
 * - createAudioNode to fall back to AudioContext
 * - ChannelStrip to warn when used outside a Track
 * - Components to conditionally access track info
 *
 * @example
 * ```tsx
 * function MyComponent() {
 *   const routing = useRouting()
 *
 *   // Safe access - routing may be null
 *   const trackId = routing?.trackId
 *   const inputNode = routing?.inputNode
 *   const outputNode = routing?.outputNode
 *
 *   if (!trackId) {
 *     console.warn('MyComponent works best inside a Track')
 *   }
 *
 *   return null
 * }
 * ```
 */
export function useRouting(): RoutingContextValue | null {
  return useContext(RoutingContext)
}

/** The ID of the track around the calling component, or undefined. */
export function useTrackId(): Accessor<string | undefined> {
  const routing = useRouting()
  return () => routing?.trackId
}
