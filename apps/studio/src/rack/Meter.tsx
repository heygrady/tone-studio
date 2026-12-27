import type { Reading } from '@heygrady/tone-mixer'
import type { JSX } from '@solidjs/web'
import { type Accessor, createEffect, createSignal, For } from 'solid-js'

/** What the bottom of the meter stands for, in dBFS. */
const BOTTOM = -48
/** How fast it falls after a peak, in dB for a frame. */
const FALL = 0.6

/** How loud it is, left and right. */
export function Meter(props: {
  reading: Accessor<Reading | undefined>
}): JSX.Element {
  const [shown, setShown] = createSignal<readonly [number, number]>([
    BOTTOM,
    BOTTOM,
  ])
  createEffect(
    () => props.reading(),
    (reading) => {
      if (!reading) return
      setShown(([left, right]) => [
        Math.max(reading.left, left - FALL, BOTTOM),
        Math.max(reading.right, right - FALL, BOTTOM),
      ])
    }
  )
  return (
    <div
      class="meter"
      role="meter"
      aria-label="Level"
      aria-valuemin={BOTTOM}
      aria-valuemax={0}
      aria-valuenow={Math.round(Math.max(...shown()))}
    >
      <For each={shown()} keyed={false}>
        {(level) => (
          <span>
            <i style={{ transform: `scaleY(${1 - level() / BOTTOM})` }} />
          </span>
        )}
      </For>
    </div>
  )
}
