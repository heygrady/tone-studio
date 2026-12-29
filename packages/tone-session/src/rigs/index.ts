/**
 * What stands in the studio for a style, as plain data. This entry does not load
 * Tone.js.
 *
 * @packageDocumentation
 */

import type { DjRigId } from '@heygrady/tone-dj'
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

/** Typed map of every built-in DJ rig by its `DjRigId`. */
export const DJ_RIGS: Readonly<Record<DjRigId, Rig>> = {
  nightdrive,
  tron,
  grid,
  dreamwave,
  outrun,
}

/** Return a built-in studio `Rig` for a `DjRigId` (replaces per-app lookup tables). */
export const getRigById = (id: DjRigId): Rig => DJ_RIGS[id]

/** Every rig by the style that a song sheet names. */
export const RIGS: Readonly<Record<string, Rig | undefined>> = {
  outrun,
  grid,
  nightdrive,
  tron,
  dreamwave,
  darksynth: grid,
  starlight: dreamwave,
  ambient: dreamwave,
}
