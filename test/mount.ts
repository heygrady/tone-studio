import type { JSX } from '@solidjs/web'
import { children, createEffect, createRoot, flush } from 'solid-js'

/**
 * Mount components that draw nothing, and run their effects. Returns what
 * unmounts them.
 */
export function mount(component: () => JSX.Element | void): () => void {
  const dispose = createRoot((disposeRoot) => {
    createEffect(
      children(() => component() ?? null),
      () => {}
    )
    return disposeRoot
  })
  flush()
  return dispose
}
