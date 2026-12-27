import type { JSX } from '@solidjs/web'
import { useConsole, useListed } from './ConsoleContext.js'
import { createStrip, type StripProps } from './strip.js'

export interface ReturnProps extends Omit<StripProps, 'children'> {
  /** What the sends of a channel call it */
  name: string
}

/**
 * Where the sends of all channels arrive, for an effect that they share. The
 * effect goes around it, with nothing of the plain sound (`wet={1}`):
 *
 * @example
 * ```tsx
 * <Reverb decay={2} wet={1}>
 *   <Return name="reverb" />
 * </Reverb>
 * ```
 */
export function Return(props: ReturnProps): JSX.Element {
  const { instance } = createStrip(props)
  useListed(() => props.name, instance, useConsole().setReturns)
  return null
}
