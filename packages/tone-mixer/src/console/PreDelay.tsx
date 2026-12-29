import {
  createAudioEffect,
  createAudioNode,
} from '@heygrady/solid-tone/primitives'
import { safeRamp } from '@heygrady/tone-core/nodes'
import type { JSX } from '@solidjs/web'
import * as Tone from 'tone'

const MAX_PRE_DELAY_SECONDS = 0.1

const clampPreDelay = (value: number): number =>
  Number.isFinite(value)
    ? Math.max(0, Math.min(MAX_PRE_DELAY_SECONDS, value))
    : 0

export interface PreDelayProps {
  /** Pre-delay time in seconds (`0..0.1`). */
  seconds: number
  children?: JSX.Element
}

/**
 * Fixed-time pre-delay placed before Hall/Plate reverbs so dry transients
 * punch forward before the wet room tail blooms.
 */
export function PreDelay(props: PreDelayProps): JSX.Element {
  const { instance, Provider } = createAudioNode(
    {},
    {
      factory: () =>
        new Tone.Delay({ delayTime: 0, maxDelay: MAX_PRE_DELAY_SECONDS }),
    }
  )

  createAudioEffect(
    () => clampPreDelay(props.seconds),
    (seconds) => {
      safeRamp(instance.delayTime, seconds, 0.05)
    }
  )

  return <Provider>{props.children}</Provider>
}
