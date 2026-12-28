import type { ToneAudioNode } from 'tone'
import { trackNodeDisposed } from './audioProbe.js'

const disposedNodes = new WeakSet<object>()

/** Dispose a node that may already be gone, for example with its context. */
export function disposeNode(node: ToneAudioNode): void {
  if (!disposedNodes.has(node)) {
    disposedNodes.add(node)
    trackNodeDisposed()
  }
  try {
    node.dispose()
  } catch (error) {
    console.warn('Error disposing Tone.js node:', error)
  }
}
