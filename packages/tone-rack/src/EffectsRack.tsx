import { createAudioEffect } from '@heygrady/solid-tone/primitives'
import type { JSX } from '@solidjs/web'
import { untrack } from 'solid-js'
import { createEffects } from './createEffects.js'
import { EFFECTS, type EffectsName } from './profiles/index.js'
import { type InstrumentProps, useInstrument } from './useInstrument.js'

export interface EffectsRackProps extends InstrumentProps {
  /** Which effects rack. It keeps the one it was mounted with */
  profile: EffectsName
  /** Active tempo in BPM for bar-synced risers, swells, and downlifters. Default 120. */
  tempo?: number | undefined
  /** Active song tonic MIDI note for key-locked sub-booms and tonal sweeps. Default 33 (A1). */
  rootMidi?: number | undefined
}

/** One-shot cinematic transition FX in the live room. */
export function EffectsRack(props: EffectsRackProps): JSX.Element {
  const fx = createEffects(EFFECTS[untrack(() => props.profile)], {
    tempo: untrack(() => props.tempo),
    rootMidi: untrack(() => props.rootMidi),
  })
  createAudioEffect(
    () => props.tempo,
    (bpm) => {
      if (bpm !== undefined) fx.setTempo(bpm)
    }
  )
  createAudioEffect(
    () => props.rootMidi,
    (root) => {
      if (root !== undefined) fx.setKey(root)
    }
  )
  useInstrument(fx, props)
  return null
}
