import {
  AudioContext,
  createAudioEffect,
  createAudioNode,
} from '@heygrady/solid-tone/primitives'
import { disposeNode, safeRamp } from '@heygrady/tone-core/nodes'
import type { JSX } from '@solidjs/web'
import { onCleanup } from 'solid-js'
import * as Tone from 'tone'

const ACTIVE_CUTOFF_HZ = 20_000
const DEFAULT_PAUSED_CUTOFF_HZ = 650
const DEFAULT_ATTENUATION_DB = -5
const DEFAULT_GLIDE_SECONDS = 0.18

const normalizeCutoff = (value: number | undefined): number => {
  if (value === undefined || !Number.isFinite(value)) {
    return DEFAULT_PAUSED_CUTOFF_HZ
  }
  return Math.max(120, Math.min(ACTIVE_CUTOFF_HZ, value))
}

const normalizeAttenuationDb = (value: number | undefined): number => {
  if (value === undefined || !Number.isFinite(value)) {
    return DEFAULT_ATTENUATION_DB
  }
  return value > 0 ? -Math.min(36, value) : Math.max(-36, value)
}

const normalizeGlide = (value: number | undefined): number => {
  if (value === undefined || !Number.isFinite(value)) {
    return DEFAULT_GLIDE_SECONDS
  }
  return Math.max(0.01, Math.min(2, value))
}

export interface PauseMuffleProps {
  /** When `true`, smoothly muffles music with LPF + gain trim without stopping playback. */
  paused: boolean
  /** Low-pass cutoff frequency when paused, in Hz. Default `650`. */
  cutoffHz?: number | undefined
  /** Gain attenuation when paused, in dB. Default `-5`. */
  attenuationDb?: number | undefined
  /** Smooth transition glide time in seconds. Default `0.18`. */
  glideSeconds?: number | undefined
  children?: JSX.Element
}

/**
 * Zero-churn permanent pause-muffle processor:
 * smoothly transitions between transparent (`20 kHz, 0 dB`) and muffled
 * (`650 Hz, -5 dB`) via `safeRamp` so games can pause without skipping or
 * destroying the active track.
 */
export function PauseMuffle(props: PauseMuffleProps): JSX.Element {
  const { instance: trim, Provider: TrimProvider } = createAudioNode(
    {},
    { factory: () => new Tone.Gain(1) }
  )
  const lpf = new Tone.Filter({
    type: 'lowpass',
    frequency: ACTIVE_CUTOFF_HZ,
    Q: 0.707,
  })
  lpf.connect(trim)

  onCleanup(() => {
    disposeNode(lpf)
  })

  createAudioEffect(
    () => ({
      paused: props.paused,
      cutoffHz: normalizeCutoff(props.cutoffHz),
      attenuationDb: normalizeAttenuationDb(props.attenuationDb),
      glide: normalizeGlide(props.glideSeconds),
    }),
    ({ paused, cutoffHz, attenuationDb, glide }) => {
      safeRamp(lpf.frequency, paused ? cutoffHz : ACTIVE_CUTOFF_HZ, glide)
      safeRamp(trim.gain, paused ? Tone.dbToGain(attenuationDb) : 1, glide)
    }
  )

  return (
    <TrimProvider>
      <AudioContext value={lpf}>{props.children}</AudioContext>
    </TrimProvider>
  )
}
