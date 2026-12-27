import {
  createMeter,
  MASTER,
  type Reading,
  useConsole,
} from '@heygrady/tone-mixer'
import { type Accessor, createEffect, createMemo, createSignal } from 'solid-js'
import { eachFrame } from './eachFrame.js'

/** What the speakers get, measured for every frame. */
export function useReading(): Accessor<Reading | undefined> {
  const { outputs } = useConsole()
  const speakers = createMemo(() => outputs().get(MASTER.out))
  // The wave is the same array every time, so nothing would look changed.
  const [reading, setReading] = createSignal<Reading | undefined>(undefined)

  createEffect(speakers, (node) => {
    if (!node) return
    const meter = createMeter(node)
    const stop = eachFrame(() => setReading(meter.read()))
    return () => {
      stop()
      meter.dispose()
    }
  })
  return reading
}
