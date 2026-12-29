import type { DjRigId } from '@heygrady/tone-dj'
import type { Rig } from '../session.js'
import { dreamwave } from './dreamwave.js'
import { frenchDisco } from './frenchDisco.js'
import { grid } from './grid.js'
import { nightdrive } from './nightdrive.js'
import { outrun } from './outrun.js'
import { spaceProg } from './spaceProg.js'
import { tron } from './tron.js'

/** Typed map of every built-in DJ rig by its `DjRigId`. */
export const DJ_RIGS: Readonly<Record<DjRigId, Rig>> = {
  nightdrive,
  tron,
  grid,
  dreamwave,
  outrun,
  'french-disco': frenchDisco,
  'space-prog': spaceProg,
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
  disco: frenchDisco,
  'french-disco': frenchDisco,
  'space-prog': spaceProg,
}
