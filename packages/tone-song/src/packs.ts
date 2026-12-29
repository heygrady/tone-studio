/**
 * Pluggable genre packs derived from the packaged Outrun / Night Drive library.
 * Apps can import `@heygrady/tone-song/packs` for focused style catalogs without
 * touching Node APIs.
 */

import { assembleSong } from './assembleSong.js'
import { STYLE_BLUEPRINTS } from './blueprints.js'
import { discoLibrary } from './genre/discoLibrary.js'
import { spaceProgLibrary } from './genre/spaceProgLibrary.js'
import { library, sheets } from './outrun.js'
import type { GenrePack } from './pack.js'

export const PACK_NAMES = [
  'nightdrive',
  'grid',
  'outrun',
  'ambient',
  'dreamwave',
  'darksynth',
  'starlight',
  'disco',
  'space-prog',
] as const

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

/** Dreamy lush chorus & wide stereo synthwave catalog. */
export const dreamwavePack: GenrePack = {
  name: 'dreamwave',
  library,
  sheets: pickSheets([
    'velvet-1',
    'neon-rain-1',
    'starway-1',
    'mist-1',
    'orbit-1',
  ]),
  defaultStyle: 'dreamwave',
  blueprint: STYLE_BLUEPRINTS.dreamwave,
  forms: ['progressive', 'verse-chorus', 'cinematic-build', 'ambient-drift'],
}

/** Heavy, aggressive industrial & darksynth catalog (`Forge Dark`). */
export const darksynthPack: GenrePack = {
  name: 'darksynth',
  library,
  sheets: pickSheets(['forge-1', 'abyss-1', 'circuit-1', 'crown-1']),
  defaultStyle: 'darksynth',
  blueprint: STYLE_BLUEPRINTS.darksynth,
  forms: [
    'driving-opener',
    'pre-chorus-drop',
    'halftime-bridge',
    'progressive',
  ],
}

/** Radiant Lydian & major shimmering synthwave catalog (`Solar Flare`). */
export const starlightPack: GenrePack = {
  name: 'starlight',
  library,
  sheets: pickSheets([
    'starway-1',
    'horizon-song-1',
    'crown-1',
    'midnight-1',
    'velvet-1',
  ]),
  defaultStyle: 'starlight',
  blueprint: STYLE_BLUEPRINTS.starlight,
  forms: ['pre-chorus-drop', 'verse-chorus', 'cinematic-build', 'progressive'],
}

/** Sophisticated Disco / French House catalog (Chic, Daft Punk, Parcels, Todd Terje). */
export const discoPack: GenrePack = {
  name: 'disco',
  library: discoLibrary,
  sheets: [
    assembleSong(
      discoLibrary,
      { style: 'disco', targetBars: 64, name: 'velvet-floor-1' },
      'velvet-floor-1'
    ),
    assembleSong(
      discoLibrary,
      { style: 'disco', targetBars: 64, name: 'paris-midnight-1' },
      'paris-midnight-1'
    ),
  ],
  defaultStyle: 'disco',
  blueprint: STYLE_BLUEPRINTS.disco,
  forms: ['verse-chorus', 'progressive', 'driving-opener', 'pre-chorus-drop'],
}

/** 80s Pink Floyd / Space-Prog synth-rock catalog. */
export const spaceProgPack: GenrePack = {
  name: 'space-prog',
  library: spaceProgLibrary,
  sheets: [
    assembleSong(
      spaceProgLibrary,
      { style: 'space-prog', targetBars: 64, name: 'astral-echo-1' },
      'astral-echo-1'
    ),
    assembleSong(
      spaceProgLibrary,
      { style: 'space-prog', targetBars: 64, name: 'prism-horizon-1' },
      'prism-horizon-1'
    ),
  ],
  defaultStyle: 'space-prog',
  blueprint: STYLE_BLUEPRINTS['space-prog'],
  forms: ['cinematic-build', 'ambient-drift', 'progressive', 'halftime-bridge'],
}

/** Registry of all built-in genre packs. */
export const PACKS: Record<PackName, GenrePack> = {
  nightdrive: nightdrivePack,
  grid: gridPack,
  outrun: outrunPack,
  ambient: ambientPack,
  dreamwave: dreamwavePack,
  darksynth: darksynthPack,
  starlight: starlightPack,
  disco: discoPack,
  'space-prog': spaceProgPack,
}
