import type { JSX } from '@solidjs/web'
import { untrack } from 'solid-js'

export interface KnobProps {
  name: string
  /** From 0 to 1 */
  value: number
  onTurn: (value: number) => void
}

/** Pixels from one end to the other. */
const TRAVEL = 220
/** How far it turns, in degrees. */
const TURN = 270
const RADIUS = 40
const LENGTH = (2 * Math.PI * RADIUS * TURN) / 360

/** Drag it up and down. A double click puts it back. */
export function Knob(props: KnobProps): JSX.Element {
  const start = untrack(() => props.value)
  let drag: { y: number; value: number } | undefined

  const turn = (value: number) =>
    props.onTurn(Math.round(Math.min(1, Math.max(0, value)) * 1000) / 1000)

  const onKeyDown = (event: KeyboardEvent) => {
    const value = {
      ArrowUp: props.value + 0.05,
      ArrowRight: props.value + 0.05,
      ArrowDown: props.value - 0.05,
      ArrowLeft: props.value - 0.05,
      Home: 0,
      End: 1,
    }[event.key]
    if (value === undefined) return
    event.preventDefault()
    turn(value)
  }

  return (
    <div
      class="knob"
      role="slider"
      tabindex="0"
      aria-label={props.name}
      aria-valuemin="0"
      aria-valuemax="1"
      aria-valuenow={props.value}
      onKeyDown={onKeyDown}
      onDblClick={() => turn(start)}
      onPointerDown={(event) => {
        event.currentTarget.setPointerCapture(event.pointerId)
        drag = { y: event.clientY, value: props.value }
      }}
      onPointerMove={(event) => {
        if (drag) turn(drag.value + (drag.y - event.clientY) / TRAVEL)
      }}
      onLostPointerCapture={() => {
        drag = undefined
      }}
    >
      <svg viewBox="-50 -50 100 100" aria-hidden="true">
        <circle class="face" r="48" />
        <g transform={`rotate(${90 + (360 - TURN) / 2})`}>
          <circle class="path" r={RADIUS} stroke-dasharray={`${LENGTH} 1000`} />
          <circle
            class="value"
            r={RADIUS}
            stroke-dasharray={`${LENGTH * props.value} 1000`}
          />
          <line
            class="value"
            x1="18"
            x2={RADIUS}
            transform={`rotate(${TURN * props.value})`}
          />
        </g>
      </svg>
      <span>{props.name}</span>
    </div>
  )
}
