import type { InstrumentControl } from '@heygrady/tone-core/nodes'
import type { Accessor } from 'solid-js'
import { InstrumentRegistry } from '../core/registry/InstrumentRegistry.js'

/**
 * Find a mounted instrument by ID. Read the result when you need it, because
 * the instrument may mount later, or not at all.
 *
 * @example
 * ```tsx
 * const lead = useInstrumentControl(() => 'lead')
 *
 * <button onClick={() => lead()?.triggerAttackRelease('C4', '8n')}>Play</button>
 * ```
 */
export function useInstrumentControl(
  id: Accessor<string>
): Accessor<InstrumentControl | undefined> {
  return () => {
    InstrumentRegistry.getVersion()
    return InstrumentRegistry.get(id())
  }
}
