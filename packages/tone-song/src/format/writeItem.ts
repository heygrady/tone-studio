import type { Item, Pattern, Progression, SongSheet } from '../types.js'
import { MOODS, PATTERN_PARTS } from '../types.js'
import { writeHarmony } from './readHarmony.js'
import { tidyBar } from './readPattern.js'
import { COUNT, hasNotes, writeRow } from './signs.js'

/**
 * Lines such as `key: A minor`, without the ones that have nothing to say. Each
 * stays one line, also when somebody has put a line break into a note.
 */
function writeFields(
  fields: readonly (readonly [string, string | number | undefined])[]
): string {
  return fields
    .filter(([, value]) => value !== undefined)
    .map(
      ([key, value]) => `${key}: ${String(value).replaceAll(/\r?\n/g, ' ')}\n`
    )
    .join('')
}

function writePattern(pattern: Pattern): string {
  const head = writeFields([
    ['pattern', pattern.name],
    ['part', pattern.part],
    ['in', hasNotes(pattern.part) ? (pattern.in ?? 'chord') : undefined],
    ['lands', pattern.lands],
    ['note', pattern.note],
  ])
  const bars = pattern.bars.map((bar, index) =>
    [
      `bar ${index + 1}`.padEnd(8) + COUNT,
      ...Object.entries(tidyBar(bar, pattern.part)).map(([label, steps]) =>
        writeRow(label, steps)
      ),
    ].join('\n')
  )
  return `${head}\n${bars.join('\n\n')}\n`
}

function writeProgression(progression: Progression): string {
  return writeFields([
    ['progression', progression.name],
    ['mode', progression.mode],
    ['note', progression.note],
    ['harmony', writeHarmony(progression.harmony)],
  ])
}

function writeSheet(sheet: SongSheet): string {
  const head = writeFields([
    ['sheet', sheet.name],
    ['style', sheet.style],
    ['key', sheet.key],
    ['tempo', sheet.tempo],
    ['seed', sheet.seed],
    ['phrase', sheet.phrase],
    ['loop', sheet.loop],
    ['note', sheet.note],
  ])
  const sections = sheet.sections.map((section) =>
    writeFields([
      ['section', section.name],
      ['bars', section.bars],
      [
        'harmony',
        typeof section.harmony === 'string'
          ? section.harmony
          : writeHarmony(section.harmony),
      ],
      ...PATTERN_PARTS.map((part) => [part, section.patterns[part]] as const),
      [
        'moods',
        MOODS.map((mood) => `${mood} ${section.moods[mood]}`).join(', '),
      ],
      ['note', section.note],
    ])
  )
  return [head, ...sections].join('\n')
}

/** Write an item as text. Reading the text gives the same item again. */
export function writeItem(item: Item): string {
  switch (item.kind) {
    case 'pattern':
      return writePattern(item)
    case 'progression':
      return writeProgression(item)
    case 'sheet':
      return writeSheet(item)
  }
}

/** Write several items into one text, with an empty line between them. */
export function writeItems(items: readonly Item[]): string {
  return items.map(writeItem).join('\n')
}
