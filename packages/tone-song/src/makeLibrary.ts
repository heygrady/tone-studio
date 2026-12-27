import type { Item, Library, Pattern, Progression } from './types.js'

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

/** The pattern with this name, also if the name is one like `constructor`. */
export function findPattern(
  library: Library,
  name: string
): Pattern | undefined {
  return Object.hasOwn(library.patterns, name)
    ? library.patterns[name]
    : undefined
}

export function findProgression(
  library: Library,
  name: string
): Progression | undefined {
  return Object.hasOwn(library.progressions, name)
    ? library.progressions[name]
    : undefined
}
