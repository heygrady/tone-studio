/**
 * Shared prop interfaces for device components
 *
 * Device components are Body Domain components:
 * - VoiceAllocator: Polyphonic voice management (MIDI/Note routing)
 *
 * These are distinct from the Routing Domain (Track, Bus, Send)
 * which handles audio signal routing.
 */

import type { JSX } from '@solidjs/web'

/**
 * Voice stealing mode for VoiceAllocator
 */
export type VoiceStealMode = 'soonest' | 'oldest' | 'quietest' | 'none'

/**
 * Props for VoiceAllocator component.
 * Manages polyphonic voice allocation with stealing strategies.
 */
export interface VoiceAllocatorProps {
  /** Unique identifier for this VoiceAllocator (used in InstrumentRegistry) */
  id: string
  /** Maximum number of simultaneous voices */
  maxVoices?: number
  /** Voice stealing strategy when pool is full */
  stealing?: VoiceStealMode
  /** Children (typically effects that chain from the allocator) */
  children?: JSX.Element
}
