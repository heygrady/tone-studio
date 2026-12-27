/**
 * Write the music of `library/outrun` into `src/outrun.ts`, so that an app has it as
 * plain data, without reading files. Run it after every change to the texts:
 *
 *     yarn workspace @heygrady/tone-song pack-music
 */

import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { LIBRARY_FOLDER, readFolder } from '../dist/files.js'

const reading = readFolder(join(LIBRARY_FOLDER, 'outrun'))
if (reading.problems) {
  console.error(reading.problems)
  process.exit(1)
}
const { library, sheets } = reading

writeFileSync(
  fileURLToPath(new URL('../src/outrun.ts', import.meta.url)),
  `/**
 * The music in \`library/outrun\` as plain data, for apps that cannot read files.
 * Written by \`yarn workspace @heygrady/tone-song pack-music\`. Change the texts instead.
 */

import type { GenrePack } from './pack.js'
import type { Library, SongSheet } from './types.js'

/** All patterns and progressions of the style. */
export const library: Library = ${JSON.stringify(library)}

/** All songs of the style, in the order in which they lead into each other. */
export const sheets: SongSheet[] = ${JSON.stringify(sheets)}

/** Pluggable pack bundling the Outrun / Night Drive library and sheets. */
export const outrunPack: GenrePack = {
  name: 'outrun',
  library,
  sheets,
  defaultStyle: 'nightdrive',
}
`
)
