import { fileURLToPath } from 'node:url'
import { readFolder } from '../../src/files.js'

/**
 * A song with everything in it, only for the tests. The music in `library/` gets
 * better over time, and these notes have to stay as they are.
 */
const { library, sheets, problems } = readFolder(
  fileURLToPath(new URL('./song.txt', import.meta.url))
)
const [sheet] = sheets
if (!sheet || problems) throw new Error(problems || 'no song')

export const outrun = library
export const sampleSheet = sheet
