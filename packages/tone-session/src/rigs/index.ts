/**
 * What stands in the studio for a style, as plain data. This entry does not load
 * Tone.js.
 *
 * @packageDocumentation
 */

import type { Rig } from '../session.js'
import { grid } from './grid.js'
import { nightdrive } from './nightdrive.js'
import { outrun } from './outrun.js'

export * from '../timbreDna.js'
export * from './grid.js'
export * from './nightdrive.js'
export * from './outrun.js'

/** Every rig by the style that a song sheet names. */
export const RIGS: Readonly<Record<string, Rig | undefined>> = {
  outrun,
  grid,
  nightdrive,
}
