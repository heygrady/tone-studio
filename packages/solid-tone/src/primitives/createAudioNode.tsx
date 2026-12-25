import {
  audioProbe,
  disposeNode,
  withoutRamps,
} from '@heygrady/tone-core/nodes'
import type { JSX } from '@solidjs/web'
import { omit, onCleanup, untrack } from 'solid-js'
import type { ToneAudioNode } from 'tone'
import { AudioContext, useUpstream } from '../context/AudioContext.js'
import { useRouting } from '../context/RoutingContext.js'
import { useConnect } from '../hooks/useConnect.js'
import { createAudioEffect } from './createAudioEffect.js'

/** What the props are now. Without the children, which mount when read. */
export type PropValues<P> = Omit<P, 'children'>

export interface CreateAudioNodeOptions<T extends ToneAudioNode, P> {
  /** Makes the node, once. */
  factory: (values: PropValues<P>) => T
  /** Puts the props on the node: once after it is made, then at every change. */
  sync?: ((node: T, values: PropValues<P>) => void) | undefined
}

export interface CreateAudioNodeResult<T extends ToneAudioNode> {
  /** The Tone.js node */
  instance: T
  /** Connects the children of the component to this node. */
  Provider: (props: { children: JSX.Element }) => JSX.Element
}

/**
 * Make a Tone.js node that lives as long as the calling component. All
 * components that make sound are built on this.
 *
 * It connects the node to the track it is in, or else to the component around
 * it, and disposes it at the end.
 *
 * @example
 * ```tsx
 * function Volume(props: { volume: number; children: JSX.Element }) {
 *   const { Provider } = createAudioNode(props, {
 *     factory: () => new Tone.Volume(),
 *     sync: (node, values) => safeRamp(node.volume, values.volume, 0.1),
 *   })
 *   return <Provider>{props.children}</Provider>
 * }
 * ```
 */
export function createAudioNode<T extends ToneAudioNode, P extends object>(
  props: P,
  { factory, sync }: CreateAudioNodeOptions<T, P>
): CreateAudioNodeResult<T> {
  const ownProps = omit(props, 'children' as never) as unknown as PropValues<P>
  const values = (): PropValues<P> => ({ ...ownProps })
  // Read once on purpose: later changes reach the node through `sync`.
  const instance = factory(untrack(values))
  onCleanup(() => disposeNode(instance))

  // The start of the track's chain, or the node around this one.
  const routing = useRouting()
  const upstream = useUpstream()
  useConnect(instance, routing?.inputNode ?? upstream)

  if (sync !== undefined) {
    let settled = false
    createAudioEffect(values, (next) => {
      const t0 = performance.now()
      if (settled) sync(instance, next)
      else withoutRamps(() => sync(instance, next))
      settled = true
      const dt = performance.now() - t0
      audioProbe.onSync?.(dt)
      if (dt > 5) {
        console.warn(
          `[audioSync] createAudioNode type=${instance.name} took ${dt.toFixed(0)}ms`
        )
      }
    })
  }

  const Provider = (inner: { children: JSX.Element }): JSX.Element => (
    <AudioContext value={instance}>{inner.children}</AudioContext>
  )

  return { instance, Provider }
}
