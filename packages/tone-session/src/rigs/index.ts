/**
 * What stands in the studio for a style, as plain data. This entry does not load
 * Tone.js.
 *
 * @packageDocumentation
 */

import type { Rig } from '../session.js'
import { dreamwave } from './dreamwave.js'
import { grid } from './grid.js'
import { nightdrive } from './nightdrive.js'
import { outrun } from './outrun.js'
import { tron } from './tron.js'

export * from '../timbreDna.js'
export * from './dreamwave.js'
export * from './grid.js'
export * from './nightdrive.js'
export * from './outrun.js'
export * from './tron.js'

/** Every rig by the style that a song sheet names. */
export const RIGS: Readonly<Record<string, Rig | undefined>> = {
  outrun,
  grid,
  nightdrive,
  tron,
  dreamwave,
}
