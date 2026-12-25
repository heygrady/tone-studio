import type { ToneAudioNode } from 'tone'
import { createAudioEffect } from '../primitives/createAudioEffect.js'

/** Connect a node to another. Returns what disconnects them. */
export function connect(node: ToneAudioNode, target: ToneAudioNode) {
  node.connect(target)
  return () => {
    try {
      node.disconnect(target)
    } catch {
      // One of the two was disposed first.
    }
  }
}

/** Connect a node to another, for as long as the calling component lives. */
export function useConnect(
  node: ToneAudioNode,
  target: ToneAudioNode | null
): void {
  if (target === null) return
  createAudioEffect(
    () => target,
    (to) => connect(node, to)
  )
}
