import type { Item, Library, Pattern, Progression, SongSheet } from './types.js'

/** Sheet-local definitions checked ahead of the shared library. */
type SheetLocals = Pick<SongSheet, 'patterns' | 'progressions'>

/**
 * Collect patterns and progressions by name. A later one replaces an earlier one
 * with the same name, so `makeLibrary([...old, ...changed])` puts changes on top.
 * Sheets are left out: a sheet uses a library, and is not in it.
 */
export function makeLibrary(items: Iterable<Item>): Library {
  const library: Library = { patterns: {}, progressions: {} }
  for (const item of items) {
    if (item.kind === 'pattern') library.patterns[item.name] = item
    if (item.kind === 'progression') library.progressions[item.name] = item
  }
  return library
}

/**
 * The pattern with this name (sheet-local `sheet.patterns` take precedence over
 * `library.patterns`), also safe for names like `constructor`.
 */
export function findPattern(
  library: Library,
  name: string,
  sheet?: SheetLocals
): Pattern | undefined {
  if (sheet?.patterns && Object.hasOwn(sheet.patterns, name)) {
    return sheet.patterns[name]
  }
  return Object.hasOwn(library.patterns, name)
    ? library.patterns[name]
    : undefined
}

/**
 * The progression with this name (sheet-local `sheet.progressions` take precedence
 * over `library.progressions`).
 */
export function findProgression(
  library: Library,
  name: string,
  sheet?: SheetLocals
): Progression | undefined {
  if (sheet?.progressions && Object.hasOwn(sheet.progressions, name)) {
    return sheet.progressions[name]
  }
  return Object.hasOwn(library.progressions, name)
    ? library.progressions[name]
    : undefined
}
