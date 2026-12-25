import type { SourceControl } from '@heygrady/tone-core/nodes'
import type { Accessor } from 'solid-js'
import { SourceRegistry } from '../core/registry/SourceRegistry.js'

/**
 * Find a mounted source by ID. Read the result when you need it, because the
 * source may mount later, or not at all.
 *
 * @example
 * ```tsx
 * const wobble = useSourceControl(() => 'wobble')
 *
 * <button onClick={() => wobble()?.start()}>Start</button>
 * ```
 */
export function useSourceControl(
  id: Accessor<string>
): Accessor<SourceControl | undefined> {
  return () => {
    SourceRegistry.getVersion()
    return SourceRegistry.get(id())
  }
}
