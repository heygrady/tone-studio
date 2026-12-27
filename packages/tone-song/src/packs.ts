/**
 * Pluggable genre packs derived from the packaged Outrun / Night Drive library.
 * Apps can import `@heygrady/tone-song/packs` for focused style catalogs without
 * touching Node APIs.
 */

import { STYLE_BLUEPRINTS } from './blueprints.js'
import { library, sheets } from './outrun.js'
import type { GenrePack } from './pack.js'

export const PACK_NAMES = ['nightdrive', 'grid', 'outrun', 'ambient'] as const

export type PackName = (typeof PACK_NAMES)[number]

const pickSheets = (names: readonly string[]) => {
  const allowed = new Set(names)
  return sheets.filter((sheet) => allowed.has(sheet.name))
}

/** Focused Night Drive highway catalog (warm 94–104 BPM nocturnal sheets). */
export const nightdrivePack: GenrePack = {
  name: 'nightdrive',
  library,
  sheets: pickSheets([
    'nightdrive-1',
    'midnight-1',
    'neon-rain-1',
    'starway-1',
    'horizon-song-1',
    'velvet-1',
  ]),
  defaultStyle: 'nightdrive',
  blueprint: STYLE_BLUEPRINTS.nightdrive,
  forms: ['progressive', 'verse-chorus', 'driving-opener'],
}

/** Cinematic Grid catalog (hypnotic 16th arps, solemn brass, intense combat). */
export const gridPack: GenrePack = {
  name: 'grid',
  library,
  sheets: pickSheets(['circuit-1', 'abyss-1', 'crown-1', 'forge-1']),
  defaultStyle: 'grid',
  blueprint: STYLE_BLUEPRINTS.grid,
  forms: ['progressive', 'driving-opener'],
}

/** Full Outrun / Synthwave catalog (all 16 sheets). */
export const outrunPack: GenrePack = {
  name: 'outrun',
  library,
  sheets,
  defaultStyle: 'nightdrive',
  blueprint: STYLE_BLUEPRINTS.outrun,
  forms: ['verse-chorus', 'driving-opener', 'progressive'],
}

/** Calm atmospheric / planetary menu catalog. */
export const ambientPack: GenrePack = {
  name: 'ambient',
  library,
  sheets: pickSheets(['drift-1', 'orbit-1', 'mist-1', 'velvet-1', 'abyss-1']),
  defaultStyle: 'ambient',
  blueprint: STYLE_BLUEPRINTS.ambient,
  forms: ['ambient-drift'],
}

/** Registry of all built-in genre packs. */
export const PACKS: Record<PackName, GenrePack> = {
  nightdrive: nightdrivePack,
  grid: gridPack,
  outrun: outrunPack,
  ambient: ambientPack,
}
