/**
 * Storage for Bus and Track nodes by ID
 *
 * Enables Send components to find Bus and Track components across the component tree.
 * Since Buses, Tracks, and Sends may be in different branches of the tree, we need
 * a registry to store node references for lookup.
 *
 * This registry is specifically for Track/Bus routing (audio signal routing).
 * Instruments and voice allocators use InstrumentRegistry.
 *
 * This is a simple module-level Map, not Redux state, because:
 * 1. Tone.js nodes are not serializable
 * 2. We only need runtime lookup, not persistence
 * 3. The registry is cleared when components unmount
 */

import type { ToneAudioNode } from 'tone'

/**
 * Entry in the routing registry
 */
export interface RoutingEntry {
  /** The Tone.js audio node (typically a Channel) */
  node: ToneAudioNode
  /** Pre-fader input node (for pre-fader sends) */
  preFaderNode?: ToneAudioNode
}

/**
 * Module-level registry for Bus nodes
 */
const busRegistry = new Map<string, RoutingEntry>()

/**
 * Module-level registry for Track output nodes
 * Used by Send components to tap from a track in Remote Mode
 */
const trackNodeRegistry = new Map<string, RoutingEntry>()

// ─────────────────────────────────────────────────────────────
// Bus Registry Functions
// ─────────────────────────────────────────────────────────────

/**
 * Register a Bus node in the routing registry
 * @param id - Unique identifier for the Bus
 * @param entry - The routing entry containing node references
 */
export function registerBus(id: string, entry: RoutingEntry): void {
  busRegistry.set(id, entry)
}

/**
 * Unregister a Bus node from the routing registry
 * @param id - The Bus identifier to remove
 */
export function unregisterBus(id: string): void {
  busRegistry.delete(id)
}

/**
 * Get a Bus node from the registry
 * @param id - The Bus identifier to look up
 * @returns The routing entry or undefined if not found
 */
export function getBus(id: string): RoutingEntry | undefined {
  return busRegistry.get(id)
}

/**
 * Check if a Bus exists in the registry
 * @param id - The Bus identifier to check
 */
export function hasBus(id: string): boolean {
  return busRegistry.has(id)
}

/**
 * Get all registered Bus IDs
 */
export function getBusIds(): string[] {
  return Array.from(busRegistry.keys())
}

// ─────────────────────────────────────────────────────────────
// Track Node Registry Functions
// ─────────────────────────────────────────────────────────────

/**
 * Register a Track's output node in the routing registry
 * This enables Send components to tap from a track in Remote Mode
 * @param id - Track identifier
 * @param entry - The routing entry containing the track's output node
 */
export function registerTrackNode(id: string, entry: RoutingEntry): void {
  trackNodeRegistry.set(id, entry)
}

/**
 * Unregister a Track's output node from the routing registry
 * @param id - Track identifier to remove
 */
export function unregisterTrackNode(id: string): void {
  trackNodeRegistry.delete(id)
}

/**
 * Get a Track's output node from the registry
 * Used by Send components to tap from a track in Remote Mode
 * @param id - Track identifier to look up
 * @returns The routing entry or undefined if not found
 */
export function getTrackNode(id: string): RoutingEntry | undefined {
  return trackNodeRegistry.get(id)
}

/**
 * Check if a Track node exists in the registry
 * @param id - Track identifier to check
 */
export function hasTrackNode(id: string): boolean {
  return trackNodeRegistry.has(id)
}

/**
 * Get all registered Track node IDs
 */
export function getTrackNodeIds(): string[] {
  return Array.from(trackNodeRegistry.keys())
}

// ─────────────────────────────────────────────────────────────
// Utility Functions
// ─────────────────────────────────────────────────────────────

/**
 * Clear all registered Buses and Track nodes (for testing/cleanup)
 */
export function clearRegistry(): void {
  busRegistry.clear()
  trackNodeRegistry.clear()
}
