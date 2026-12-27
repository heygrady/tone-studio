/**
 * Show what texts in the song format become.
 *
 *     yarn workspace @heygrady/tone-song show                     the sample song
 *     yarn workspace @heygrady/tone-song show my.txt other.txt    your own files
 *     … --seed 7        another take
 *     … --bars 9-12     the notes of some bars, counted from 1
 *
 * Paths count from the root of the repo. Files are used on top of the small library
 * of this package.
 */

import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'
import {
  type Item,
  formatProblems,
  makeLibrary,
  OUTRUN_TEXT,
  readBack,
  readItems,
  SAMPLE_TEXT,
  showBars,
  showSheet,
  writeItem,
} from '../dist/index.js'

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
const files = positionals.map((name) => {
  const path = resolve(root, name)
  if (!existsSync(path)) stop(`There is no file ${name} → a path from ${root}`)
  return { name, text: readFileSync(path, 'utf8') }
})
if (files.length === 0) files.push({ name: 'sample', text: SAMPLE_TEXT })

const texts = [OUTRUN_TEXT, ...files.map(({ text }) => text)]
const library = makeLibrary(texts.flatMap((text) => readItems(text).items))

const items: Item[] = []
for (const { name, text } of files) {
  const reading = readItems(text, library)
  items.push(...reading.items)
  if (reading.problems.length > 0) {
    console.error(`${formatProblems(reading.problems, text, name)}\n`)
    process.exitCode = 1
  }
}

const sheets = items.filter((item) => item.kind === 'sheet')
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
if (sheets.length === 0) {
  for (const item of items) {
    console.log(writeItem(item))
    if (item.kind === 'pattern') console.log(readBack(item))
  }
}
