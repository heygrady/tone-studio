import { createAudioEffect } from '@heygrady/solid-tone/primitives'
import type { JSX } from '@solidjs/web'
import { untrack } from 'solid-js'
import { createEffects } from './createEffects.js'
import { EFFECTS, type EffectsName } from './profiles/index.js'
import { type InstrumentProps, useInstrument } from './useInstrument.js'

export interface EffectsRackProps extends InstrumentProps {
  /** Which effects rack. It keeps the one it was mounted with */
  profile: EffectsName
  /** Active tempo in BPM for bar-synced risers and swells. Default 120. */
  tempo?: number | undefined
}

/** One-shot cinematic transition FX in the live room. */
export function EffectsRack(props: EffectsRackProps): JSX.Element {
  const fx = createEffects(EFFECTS[untrack(() => props.profile)], {
    tempo: untrack(() => props.tempo),
  })
  createAudioEffect(
    () => props.tempo,
    (bpm) => {
      if (bpm !== undefined) fx.setTempo(bpm)
    }
  )
  useInstrument(fx, props)
  return null
}
