import { createAudioNode } from '@heygrady/solid-tone/primitives'
import { createCeiling } from '@heygrady/tone-core/nodes'
import type { JSX } from '@solidjs/web'
import { useConsole, useListed } from './ConsoleContext.js'
import { createStrip, type StripProps } from './strip.js'

/** The names of the two places where the whole mix can be heard. */
export const MASTER = {
  /** Behind the fader, and before the ceiling: shows how hard the mix pushes */
  fader: 'master fader',
  /** What the speakers get */
  out: 'master',
} as const

/**
 * The last strip. Everything goes through it to the speakers, and it lets
 * nothing past -1 dBFS.
 */
export function Master(props: StripProps): JSX.Element {
  const { setOutputs } = useConsole()
  const { instance, Provider } = createAudioNode(
    {},
    { factory: () => createCeiling() }
  )
  useListed(() => MASTER.out, instance, setOutputs)
  return (
    <Provider>
      <Fader {...props} />
    </Provider>
  )
}

function Fader(props: StripProps): JSX.Element {
  const { instance, Provider } = createStrip(props)
  useListed(() => MASTER.fader, instance, useConsole().setOutputs)
  return <Provider>{props.children}</Provider>
}
