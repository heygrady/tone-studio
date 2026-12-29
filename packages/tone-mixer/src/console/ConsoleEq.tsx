import {
  createAudioEffect,
  createAudioNode,
} from '@heygrady/solid-tone/primitives'
import { safeRamp } from '@heygrady/tone-core/nodes'
import type { JSX } from '@solidjs/web'
import * as Tone from 'tone'

/** Settings for the fixed 3-band console channel EQ. */
export interface ConsoleEqSettings {
  /** Low-shelf gain at 80 Hz, in dB (`-12..+12`). Default `0`. */
  readonly lowDb?: number | undefined
  /** Mid peaking bell gain at `midHz`, in dB (`-12..+12`). Default `0`. */
  readonly midDb?: number | undefined
  /** Mid peaking bell center frequency, in Hz (`200..6000`). Default `1000`. */
  readonly midHz?: number | undefined
  /** High-shelf gain at 10 kHz, in dB (`-12..+12`). Default `0`. */
  readonly highDb?: number | undefined
}

export interface ConsoleEqProps {
  /** Optional 3-band EQ settings. Defaults to flat `0 dB` (transparent bypass). */
  eq?: ConsoleEqSettings | undefined
  children?: JSX.Element
}

const clampDb = (db: number | undefined): number => {
  if (db === undefined || !Number.isFinite(db)) return 0
  return Math.min(12, Math.max(-12, db))
}

const clampMidHz = (hz: number | undefined): number => {
  if (hz === undefined || !Number.isFinite(hz)) return 1000
  return Math.min(6000, Math.max(200, hz))
}

/**
 * Permanent zero-churn 3-band console channel EQ (`lowshelf @ 80 Hz` →
 * `peaking @ midHz` → `highshelf @ 10 kHz`). Updates smoothly via `safeRamp`
 * with zero node teardowns or rebuilds.
 */
export function ConsoleEq(props: ConsoleEqProps): JSX.Element {
  const { instance: high, Provider: HighProvider } = createAudioNode(
    {},
    {
      factory: () =>
        new Tone.Filter({ type: 'highshelf', frequency: 10_000, gain: 0 }),
    }
  )
  const { instance: mid, Provider: MidProvider } = createAudioNode(
    {},
    {
      factory: () =>
        new Tone.Filter({ type: 'peaking', frequency: 1000, Q: 1.0, gain: 0 }),
    }
  )
  const { instance: low, Provider: LowProvider } = createAudioNode(
    {},
    {
      factory: () =>
        new Tone.Filter({ type: 'lowshelf', frequency: 80, gain: 0 }),
    }
  )

  createAudioEffect(
    () => clampDb(props.eq?.lowDb),
    (db) => safeRamp(low.gain, db, 0.05)
  )
  createAudioEffect(
    () => ({
      db: clampDb(props.eq?.midDb),
      hz: clampMidHz(props.eq?.midHz),
    }),
    ({ db, hz }) => {
      safeRamp(mid.gain, db, 0.05)
      safeRamp(mid.frequency, hz, 0.05)
    }
  )
  createAudioEffect(
    () => clampDb(props.eq?.highDb),
    (db) => safeRamp(high.gain, db, 0.05)
  )

  return (
    <HighProvider>
      <MidProvider>
        <LowProvider>{props.children}</LowProvider>
      </MidProvider>
    </HighProvider>
  )
}
