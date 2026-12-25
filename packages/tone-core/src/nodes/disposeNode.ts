import type { ToneAudioNode } from 'tone'

/** Dispose a node that may already be gone, for example with its context. */
export function disposeNode(node: ToneAudioNode): void {
  try {
    node.dispose()
  } catch (error) {
    console.warn('Error disposing Tone.js node:', error)
  }
}
