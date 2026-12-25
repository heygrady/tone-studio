/**
 * DeviceChainContext - Context for Device Chain State
 *
 * Provides context for components inside a DeviceChain to:
 * - Access the chain ID for identification
 * - Access the parent track ID (from RoutingContext)
 * - Check mute state for effect processing
 *
 * Domain: Body (The "Instrument")
 * DeviceChain groups instruments and effects together, providing
 * contextual information without creating audio nodes itself.
 */

import { createContext, useContext } from 'solid-js'

/**
 * Device chain context value
 *
 * This context is provided by DeviceChain and consumed by:
 * - Effect components (to check mute state)
 * - Instruments (to know their chain grouping)
 * - Debug tools (to inspect chain structure)
 */
export interface DeviceChainContextValue {
  /** Unique identifier for this device chain */
  chainId: string

  /** Associated track ID (from parent RoutingContext, or null if standalone) */
  trackId: string | null

  /** Whether the entire chain is muted (effects should disable processing) */
  muted: boolean
}

/**
 * Context for DeviceChain state.
 *
 * DeviceChain provides this context so children can:
 * - Access chain identification
 * - Check mute state
 * - Know their parent track association
 */
export const DeviceChainContext = createContext<DeviceChainContextValue | null>(
  null
)

/**
 * Access the device chain context.
 *
 * Returns null if not inside a DeviceChain. This allows:
 * - Effects to work both inside and outside DeviceChain
 * - Conditional mute handling
 * - Optional chain-aware behavior
 *
 * @returns Context value or null if not in a DeviceChain
 *
 * @example
 * ```tsx
 * function MyEffect(props) {
 *   const deviceChain = useDeviceChain()
 *
 *   createEffect(() => {
 *     // Honor mute state if inside a DeviceChain
 *     if (deviceChain?.muted) {
 *       node.wet.value = 0  // Disable processing
 *     } else {
 *       node.wet.value = props.wet ?? 1
 *     }
 *   })
 *
 *   return null
 * }
 * ```
 */
export function useDeviceChain(): DeviceChainContextValue | null {
  return useContext(DeviceChainContext)
}

/**
 * Access the device chain context (throws if not found).
 *
 * Use this when your component REQUIRES being inside a DeviceChain.
 * For optional chain awareness, use useDeviceChain() instead.
 *
 * @returns Context value
 * @throws Error if not inside a DeviceChain
 *
 * @example
 * ```tsx
 * function ChainRequiredEffect(props) {
 *   const deviceChain = useDeviceChainStrict()
 *   // Can safely use deviceChain.chainId, deviceChain.muted, etc.
 * }
 * ```
 */
export function useDeviceChainStrict(): DeviceChainContextValue {
  const context = useContext(DeviceChainContext)
  if (!context) {
    throw new Error('useDeviceChainStrict must be used within a DeviceChain')
  }
  return context
}
