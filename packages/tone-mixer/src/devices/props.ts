/**
 * Shared prop interfaces for device components
 *
 * Device components are Body Domain components:
 * - VoiceAllocator: Polyphonic voice management (MIDI/Note routing)
 *
 * They play notes. Where the sound goes is up to the console.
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
