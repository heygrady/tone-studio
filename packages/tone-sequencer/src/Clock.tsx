import { createAudioEffect } from '@heygrady/solid-tone/primitives'
import type { JSX } from '@solidjs/web'
import { createMemo } from 'solid-js'
import { getContext } from 'tone'

export interface ClockProps {
  /** Beats per minute */
  tempo: number
  /** Default false. It always starts from the beginning */
  playing?: boolean | undefined
}

/** The one place that sets the tempo, and that starts and stops the time. */
export function Clock(props: ClockProps): JSX.Element {
  const { transport } = getContext()
  const tempo = createMemo(() => props.tempo)
  const playing = createMemo(() => props.playing ?? false)

  createAudioEffect(tempo, (bpm) => {
    transport.bpm.value = bpm
  })
  createAudioEffect(playing, (on) => {
    if (!on) return
    transport.start()
    return () => transport.stop()
  })
  return null
}
