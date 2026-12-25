/**
 * AudioContext - The Plumbing
 *
 * Provides a reference to the parent's Tone.AudioNode output.
 * Enables JSX nesting to define the audio graph.
 */
import { type Context, createContext, useContext } from 'solid-js'
import type { ToneAudioNode } from 'tone'

/**
 * Context for passing audio node references down the component tree.
 * When a component renders children, it provides its output node via this context.
 */
export const AudioContext: Context<ToneAudioNode | null> =
  createContext<ToneAudioNode | null>(null)

/**
 * Get the parent audio node from context.
 * Returns null if at the root level (above Destination).
 */
export function useUpstream(): ToneAudioNode | null {
  return useContext(AudioContext)
}
