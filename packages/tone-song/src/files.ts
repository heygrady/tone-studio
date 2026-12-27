/**
 * Reading songs from a folder. This is the only part of the package that needs Node,
 * so it is an entry of its own: `@heygrady/tone-song/files`.
 */

import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import { formatProblems } from './format/Problem.js'
import { readItems } from './format/readItems.js'
import { makeLibrary } from './makeLibrary.js'
import type { Item, Library, SongSheet } from './types.js'

/** The folder with the music of this package. */
export const LIBRARY_FOLDER: string = fileURLToPath(
  new URL('../library', import.meta.url)
)

export interface FolderReading {
  /** The patterns and progressions, with the ones of `base` under them */
  library: Library
  sheets: SongSheet[]
  /** Which file each item is in, by its name */
  files: Record<string, string>
  /** Everything that is wrong, ready to be read. Empty if all is right */
  problems: string
}

function listFiles(path: string): string[] {
  if (statSync(path).isFile()) return [path]
  return readdirSync(path, { recursive: true, encoding: 'utf8' })
    .filter((name) => name.endsWith('.txt'))
    .toSorted()
    .map((name) => join(path, name))
}

/**
 * Read all `.txt` files of a folder and the folders in it, or a single file. A sheet
 * may use what is in the other files.
 *
 * @param path - A folder or a file
 * @param base - A library that the files may use and replace
 */
export function readFolder(
  path: string,
  base: Library = makeLibrary([])
): FolderReading {
  const texts = listFiles(path).map((file) => ({
    name: relative(path, file) || file,
    text: readFileSync(file, 'utf8'),
  }))
  const own: Item[] = texts.flatMap(({ text }) => readItems(text).items)
  const library = makeLibrary([
    ...Object.values(base.patterns),
    ...Object.values(base.progressions),
    ...own,
  ])

  const sheets: SongSheet[] = []
  const files: Record<string, string> = {}
  const problems: string[] = []
  for (const { name, text } of texts) {
    const reading = readItems(text, library)
    if (reading.problems.length > 0) {
      problems.push(formatProblems(reading.problems, text, name))
    }
    for (const item of reading.items) {
      const other = files[item.name]
      if (other !== undefined) {
        problems.push(
          `${name}: \`${item.name}\` is in ${other} too\n    right: a name that no other file has`
        )
      }
      files[item.name] = name
      if (item.kind === 'sheet') sheets.push(item)
    }
  }
  return { library, sheets, files, problems: problems.join('\n\n') }
}
