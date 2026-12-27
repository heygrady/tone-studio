import { makeLibrary } from '../makeLibrary.js'
import type { Item, Library } from '../types.js'
import { type Block, readBlocks } from './lines.js'
import type { Problem, Report } from './Problem.js'
import { readName } from './readFields.js'
import { readPattern } from './readPattern.js'
import { readProgression } from './readProgression.js'
import { readSheet } from './readSheet.js'

export interface Reading {
  /** Everything that is right */
  items: Item[]
  /** Everything that has to change. Items with a problem are not in `items` */
  problems: Problem[]
}

/**
 * Read patterns, progressions and sheets from a text. There can be any number of
 * them, in any order. All problems are found at once.
 *
 * @param text - The text, as described in `docs/format.md`
 * @param library - What sheets may use besides the patterns and progressions of the
 * text itself. Without it, nobody checks whether the names in a sheet exist
 */
export function readItems(text: string, library?: Library): Reading {
  const problems: Problem[] = []
  const reportFor =
    (item?: string): Report =>
    (at, wrong, right) => {
      const { line, column, width } = at
      problems.push({
        line,
        column,
        width,
        ...(item === undefined ? {} : { item }),
        wrong,
        right,
      })
    }

  const items: Item[] = []
  const broken = new Set<string>()
  const lines = new Map<string, number>()
  const blocks = readBlocks(text, reportFor())

  const read = (
    block: Block,
    readIt: (name: string, report: Report) => Item | undefined
  ): void => {
    const { value } = block.start
    const report = reportFor(value.text || undefined)
    const before = problems.length
    const name = readName(block.start, report)
    const first = lines.get(value.text)
    if (first !== undefined) {
      report(
        value,
        `the name \`${value.text}\` is taken in line ${first}`,
        'a name that nothing else in this text has'
      )
    }
    lines.set(value.text, first ?? value.line)
    const item = readIt(name ?? value.text, report)
    if (item && problems.length === before) items.push(item)
    else broken.add(value.text)
  }

  // Sheets last, because they use the others.
  const isSheet = (block: Block): boolean => block.start.key.text === 'sheet'
  for (const block of blocks) {
    if (isSheet(block)) continue
    read(block, (name, report) =>
      block.start.key.text === 'pattern'
        ? readPattern(block, name, report)
        : readProgression(block, name, report)
    )
  }
  const all = library && {
    patterns: { ...library.patterns, ...makeLibrary(items).patterns },
    progressions: {
      ...library.progressions,
      ...makeLibrary(items).progressions,
    },
  }
  for (const block of blocks.filter(isSheet)) {
    read(block, (name, report) =>
      readSheet(block, name, all, (used) => broken.has(used), report)
    )
  }

  // Back into the order of the text.
  items.sort((a, b) => (lines.get(a.name) ?? 0) - (lines.get(b.name) ?? 0))
  problems.sort((a, b) => a.line - b.line || a.column - b.column)
  return { items, problems }
}
