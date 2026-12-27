import type { JSX } from '@solidjs/web'
import { untrack } from 'solid-js'
import { createSampler, type SamplerOptions } from './createSampler.js'
import { type InstrumentProps, useInstrument } from './useInstrument.js'

export interface SamplerProps extends InstrumentProps, SamplerOptions {}

/** A sample-backed instrument in the live room. Keeps the sample map it mounted with. */
export function Sampler(props: SamplerProps): JSX.Element {
  const options = untrack((): SamplerOptions => ({
    urls: props.urls,
    ...(props.baseUrl !== undefined ? { baseUrl: props.baseUrl } : {}),
    ...(props.range !== undefined ? { range: props.range } : {}),
    ...(props.level !== undefined ? { level: props.level } : {}),
    ...(props.attack !== undefined ? { attack: props.attack } : {}),
    ...(props.release !== undefined ? { release: props.release } : {}),
    ...(props.filter !== undefined ? { filter: props.filter } : {}),
    ...(props.chorus !== undefined ? { chorus: props.chorus } : {}),
    ...(props.onload !== undefined ? { onload: props.onload } : {}),
    ...(props.onerror !== undefined ? { onerror: props.onerror } : {}),
  }))
  useInstrument(createSampler(options), props)
  return null
}
