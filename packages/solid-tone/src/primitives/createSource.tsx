import {
  createSourceControl,
  type SourceControl,
  type SourceNode,
} from '@heygrady/tone-core/nodes'
import type { Accessor } from 'solid-js'
import { useTrackId } from '../context/RoutingContext.js'
import { SourceRegistry } from '../core/registry/SourceRegistry.js'
import { createAudioEffect } from './createAudioEffect.js'
import {
  type CreateAudioNodeOptions,
  type CreateAudioNodeResult,
  createAudioNode,
} from './createAudioNode.js'

/**
 * Create a source that can be started and stopped by `props.id`, for as long as
 * the calling component lives. With `props.autoStart` it starts by itself.
 */
export function createSource<
  T extends SourceNode,
  P extends { id: string; autoStart?: boolean | undefined },
>(props: P, options: CreateAudioNodeOptions<T, P>): CreateAudioNodeResult<T> {
  const node = createAudioNode(props, options)
  registerSource(() => props.id, createSourceControl(node.instance))

  createAudioEffect(
    () => props.autoStart ?? false,
    (autoStart) => {
      if (autoStart) node.instance.start()
    }
  )

  return node
}

/** Make a control reachable by ID for as long as the calling component lives. */
export function registerSource(
  id: Accessor<string>,
  control: SourceControl
): void {
  const trackId = useTrackId()

  createAudioEffect(
    () => ({ id: id(), trackId: trackId() }),
    (own) => {
      SourceRegistry.register(own.id, control, own.trackId)
      return () => {
        SourceRegistry.unregister(own.id)
        try {
          control.stop()
        } catch {
          // It has stopped, or is gone with its context.
        }
      }
    }
  )
}
