import type { Reading } from '@heygrady/tone-mixer'
import type { JSX } from '@solidjs/web'
import { type Accessor, createEffect } from 'solid-js'

export interface WireProps {
  reading: Accessor<Reading | undefined>
}

/** The line that the sound goes along. It is straight, until there is sound. */
export function Wire(props: WireProps): JSX.Element {
  let canvas: HTMLCanvasElement | undefined

  createEffect(
    () => props.reading(),
    (reading) => canvas && draw(canvas, reading?.wave ?? new Float32Array(2))
  )
  return <canvas class="wire" ref={(element) => (canvas = element)} />
}

/** Where the wave goes up through zero, so that it stands still. */
const steady = (wave: Float32Array) => {
  for (let i = 1; i < wave.length / 2; i++) {
    if ((wave[i - 1] ?? 0) < 0 && (wave[i] ?? 0) >= 0) return i
  }
  return 0
}

function draw(canvas: HTMLCanvasElement, wave: Float32Array) {
  const { clientWidth, clientHeight } = canvas
  const scale = window.devicePixelRatio
  const width = Math.round(clientWidth * scale)
  const height = Math.round(clientHeight * scale)
  // Setting the size also clears it.
  canvas.width = width
  canvas.height = height
  const pen = canvas.getContext('2d')
  if (!pen) return

  const from = steady(wave)
  const shown = wave.subarray(from, from + Math.floor(wave.length / 2))
  pen.beginPath()
  for (let i = 0; i < shown.length; i++) {
    const x = (i / (shown.length - 1)) * width
    // Makes quiet sound easier to see, and never leaves the picture.
    const y = Math.tanh((shown[i] ?? 0) * 3)
    pen.lineTo(x, height / 2 - y * height * 0.45)
  }
  pen.strokeStyle = getComputedStyle(canvas).color
  pen.lineJoin = 'round'
  // A tube glows a little around its line.
  for (const [thickness, strength] of [
    [9, 0.1],
    [4, 0.22],
    [1.5, 1],
  ] as const) {
    pen.lineWidth = thickness * scale
    pen.globalAlpha = strength
    pen.stroke()
  }
}
