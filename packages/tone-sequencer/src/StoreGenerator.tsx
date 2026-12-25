import { createAudioEffect } from '@heygrady/solid-tone/primitives'
import type { EventStore } from './EventStore.js'
import { createGenerator, useSequencer } from './hooks.js'

interface StoreGeneratorProps {
  /** Which track to query events for */
  trackId: string
  /** The EventStore instance to query */
  store: EventStore
}

/**
 * A generator that queries an EventStore for events in the current bar range.
 * Use it for clips whose events are already known.
 *
 * When the EventStore provides per-track version signals (getTrackVersion),
 * StoreGenerator watches the signal and calls invalidateImmediate() on the
 * parent Sequencer when event data changes — enabling step-level live editing.
 */
export function StoreGenerator(props: StoreGeneratorProps) {
  const seq = useSequencer()

  // Normal bar-advance generation (pulls from EventStore on each bar tick)
  createGenerator((ctx) => {
    return props.store.query(props.trackId, ctx.barStart, ctx.barEnd)
  })

  // Live edit invalidation: watch per-track version signal.
  // When updateClip() bumps the version, this effect fires and triggers
  // invalidateImmediate() — clearing from the current bar and regenerating
  // through the normal reactive cascade with fresh EventStore data.
  createAudioEffect(
    () => props.store.getTrackVersion?.(props.trackId)?.(),
    (version) => {
      // Nothing at first (0), or for a store without versions
      if (version) seq.invalidateImmediate()
    }
  )

  return null
}
