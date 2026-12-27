import type { JSX } from '@solidjs/web'
import { untrack } from 'solid-js'
import { createEffects } from './createEffects.js'
import { EFFECTS, type EffectsName } from './profiles/index.js'
import { type InstrumentProps, useInstrument } from './useInstrument.js'

export interface EffectsRackProps extends InstrumentProps {
  /** Which effects rack. It keeps the one it was mounted with */
  profile: EffectsName
}

/** One-shot cinematic transition FX in the live room. */
export function EffectsRack(props: EffectsRackProps): JSX.Element {
  const fx = createEffects(EFFECTS[untrack(() => props.profile)])
  useInstrument(fx, props)
  return null
}
