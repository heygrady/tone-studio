import { bbsStringToStep, stepToBbsString } from '@heygrady/tone-math'
import type { Component } from 'solid-js'
import { createEffect } from 'solid-js'
import { createTransformer, useClip } from '../../../src/index.js'
import type { NoteEvent } from '../../../src/primitives/types.js'
import { useTransport } from '../../../src/transport/TransportContext.js'

export interface TestGeneratorProps {
  emitKey?: number | undefined
}

// Test generator
export const TestGenerator: Component<TestGeneratorProps> = (props) => {
  const clip = useClip()
  const { transport } = useTransport()

  // Two notes, starting a moment from now. The sequencer plays a window once,
  // so later notes for the same bar have to replace it.
  const emit = () => {
    const step = Math.floor(bbsStringToStep(String(transport.position))) + 2
    clip.emit(
      [
        {
          pitch: 60,
          time: stepToBbsString(step),
          duration: '8n',
          velocity: 0.8,
        },
        {
          pitch: 64,
          time: stepToBbsString(step + 2),
          duration: '8n',
          velocity: 0.6,
        },
      ],
      { replaceWindow: true }
    )
  }

  // At first, and again for every new key
  createEffect(() => props.emitKey, emit)

  return null
}

// Test transformer
export const DoubleVelocity: Component = () => {
  // Use createTransformer primitive
  return createTransformer((events: NoteEvent[]) =>
    events.map((e) => ({
      ...e,
      velocity: Math.min(1, e.velocity * 2),
    }))
  )
}
