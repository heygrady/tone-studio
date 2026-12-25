import {
  createInstrumentControl,
  type InstrumentControl,
  type MonophonicInstrument,
  type PolyphonicInstrument,
} from '@heygrady/tone-core/nodes'
import { type Accessor, createUniqueId, onCleanup } from 'solid-js'
import type { ToneAudioNode } from 'tone'
import { useInstrumentHost } from '../context/InstrumentHostContext.js'
import { useTrackId } from '../context/RoutingContext.js'
import { InstrumentRegistry } from '../core/registry/InstrumentRegistry.js'
import { createAudioEffect } from './createAudioEffect.js'
import {
  type CreateAudioNodeOptions,
  type CreateAudioNodeResult,
  createAudioNode,
} from './createAudioNode.js'

export interface CreateInstrumentOptions<
  T extends MonophonicInstrument | PolyphonicInstrument,
  P,
> extends CreateAudioNodeOptions<T, P> {
  /** Whether it plays many notes, and can release each one. */
  polyphonic?: boolean
  /** While this returns false, nothing plays. For samples that are loading. */
  canRespond?: () => boolean
}

/**
 * Make a control reachable by ID for as long as the calling component lives.
 *
 * Inside an instrument host (a `Sound`, a drum pad) the host is told and
 * the track is not, so that only the host shows up in `getForTrack()`.
 */
export function registerInstrument(
  id: Accessor<string>,
  control: InstrumentControl
): void {
  const trackId = useTrackId()
  const host = useInstrumentHost()
  if (host !== null) onCleanup(host.addInstrument(control))

  createAudioEffect(
    () => ({ id: id(), trackId: host ? undefined : trackId() }),
    (own) => {
      InstrumentRegistry.register(own.id, control, own.trackId)
      return () => InstrumentRegistry.unregister(own.id)
    }
  )
}

/**
 * Create an instrument that can be played by `props.id`, for as long as the
 * calling component lives. Inside a `Sound` it does not need an ID.
 */
export function createInstrument<
  T extends MonophonicInstrument | PolyphonicInstrument,
  P extends { id?: string | undefined },
>(props: P, options: CreateInstrumentOptions<T, P>): CreateAudioNodeResult<T> {
  // TypeScript cannot see that a union of nodes is a node.
  const node = createAudioNode(
    props,
    options as CreateAudioNodeOptions<ToneAudioNode, P>
  ) as unknown as CreateAudioNodeResult<T>
  const fallbackId = createUniqueId()
  const id = () => props.id ?? fallbackId

  registerInstrument(
    id,
    createInstrumentControl(node.instance, {
      get id() {
        return id()
      },
      polyphonic: options.polyphonic,
      canRespond: options.canRespond,
    })
  )

  return node
}
