import type { JSX } from '@solidjs/web'
import { useConsole, useListed } from './ConsoleContext.js'
import { createStrip, type StripProps } from './strip.js'

export interface GroupProps extends StripProps {
  name: string
}

/** Channels that are mixed together, such as everything that carries the rhythm. */
export function Group(props: GroupProps): JSX.Element {
  const { instance, Provider } = createStrip(props)
  useListed(() => props.name, instance, useConsole().setOutputs)
  return <Provider>{props.children}</Provider>
}
