/**
 * Show what texts in the song format become.
 *
 *     yarn workspace @heygrady/tone-song show                     the sample song
 *     yarn workspace @heygrady/tone-song show my.txt other.txt    your own files
 *     … --seed 7        another take
 *     … --bars 9-12     the notes of some bars, counted from 1
 *
 * A path is a file or a folder, and counts from the root of the repo. What is in it is
 * used on top of `library/outrun`.
 */

import { existsSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'
import { LIBRARY_FOLDER, readFolder } from '../dist/files.js'
import { readBack, showBars, showSheet, writeItem } from '../dist/index.js'

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: { seed: { type: 'string' }, bars: { type: 'string' } },
})

/** Say what is wrong with the call, and stop. */
function stop(message: string): never {
  console.error(message)
  process.exit(1)
}

const bars = /^(\d+)(?:-(\d+))?$/.exec(values.bars ?? '1')
if (!bars) stop(`--bars ${values.bars} is not a range → --bars 9-12`)

// Yarn runs this in the package, and all commands are called from the root.
const root = fileURLToPath(new URL('../../..', import.meta.url))
const style = join(LIBRARY_FOLDER, 'outrun')
const paths = positionals.map((name) => {
  const path = resolve(root, name)
  if (!existsSync(path)) stop(`There is no file ${name} → a path from ${root}`)
  return path
})
if (paths.length === 0) paths.push(join(style, 'songs'))

let { library } = readFolder(style)
for (const path of paths) {
  const { sheets, files, problems, library: all } = readFolder(path, library)
  library = all
  if (problems) {
    console.error(`${problems}\n`)
    process.exitCode = 1
  }
  for (const sheet of sheets) {
    const seed = values.seed ?? sheet.seed
    if (values.bars === undefined) {
      console.log(showSheet(sheet, library, seed))
    } else {
      const from = Number(bars[1]) - 1
      const to = Number(bars[2] ?? bars[1])
      console.log(showBars(sheet, library, seed, { from, to }))
    }
  }
  if (sheets.length > 0) continue
  for (const name of Object.keys(files)) {
    const pattern = library.patterns[name]
    const item = pattern ?? library.progressions[name]
    if (item) console.log(writeItem(item))
    if (pattern) console.log(readBack(pattern))
  }
}
