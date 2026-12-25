import { registerInstrument, useTrackId } from '@heygrady/solid-tone/primitives'
import type { InstrumentControl } from '@heygrady/tone-core/nodes'
import type { Component } from 'solid-js'

export type TriggerEvent = {
  type: 'attack' | 'release' | 'attackRelease' | 'setNote'
  trackId: string
  note?: string | number | undefined
  duration?: string | number | undefined
  time?: number | undefined
  velocity?: number | undefined
}

export const MockInstrument: Component<{
  id: string
  onTrigger: (e: TriggerEvent) => void
}> = (props) => {
  const trackId = useTrackId()

  const emitEvent = (event: Omit<TriggerEvent, 'trackId'>) => {
    props.onTrigger({ ...event, trackId: trackId() ?? 'unknown' })
  }

  const control: InstrumentControl = {
    triggerAttack: (note, time, velocity) => {
      const event: Omit<TriggerEvent, 'trackId'> = { type: 'attack', note }
      if (time !== undefined) event.time = time
      if (velocity !== undefined) event.velocity = velocity
      emitEvent(event)
    },
    triggerRelease: (note, time) => {
      const event: Omit<TriggerEvent, 'trackId'> = { type: 'release', note }
      if (time !== undefined) event.time = time
      emitEvent(event)
    },
    releaseAll: (time) => {
      const event: Omit<TriggerEvent, 'trackId'> = { type: 'release' }
      if (time !== undefined) event.time = time
      emitEvent(event)
    },
    triggerAttackRelease: (note, duration, time, velocity) => {
      const event: Omit<TriggerEvent, 'trackId'> = {
        type: 'attackRelease',
        note,
        duration,
      }
      if (time !== undefined) event.time = time
      if (velocity !== undefined) event.velocity = velocity
      emitEvent(event)
    },
    setNote: (note, time) => {
      const event: Omit<TriggerEvent, 'trackId'> = { type: 'setNote', note }
      if (time !== undefined) event.time = time
      emitEvent(event)
    },
    dispose: () => {},
    getParam: () => 0,
    setParam: () => {},
  }

  registerInstrument(() => props.id, control)

  return null
}
