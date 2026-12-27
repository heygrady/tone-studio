import type { Section, SongSheet } from '../types.js'

/** Where a bar of the song is in its sheet. */
export interface Spot {
  section: Section
  /** The bar of the section, counted from 0 */
  bar: number
  /** How often the song has gone back to its `loop` section */
  round: number
}

/** The bars of a sheet, from its first section to its last. */
export function countBars(sheet: SongSheet): number {
  return sheet.sections.reduce((sum, section) => sum + section.bars, 0)
}

/** The sections before the one that a song goes back to, and the ones that repeat. */
function splitSections(sheet: SongSheet): [Section[], Section[]] {
  const target = sheet.sections.findIndex(({ name }) => name === sheet.loop)
  return target === -1
    ? [sheet.sections, []]
    : [sheet.sections.slice(0, target), sheet.sections.slice(target)]
}

/** Find a bar of the song. After the end of a sheet without `loop`, there is none. */
export function findBar(sheet: SongSheet, bar: number): Spot | undefined {
  const total = countBars(sheet)
  let inSheet = bar
  let round = 0
  if (bar >= total) {
    const [once, again] = splitSections(sheet)
    const before = countBars({ ...sheet, sections: once })
    const looped = countBars({ ...sheet, sections: again })
    if (looped === 0) return
    round = Math.floor((bar - before) / looped)
    inSheet = before + ((bar - before) % looped)
  }
  for (const section of sheet.sections) {
    if (inSheet < 0) return
    if (inSheet < section.bars) return { section, bar: inSheet, round }
    inSheet -= section.bars
  }
  return
}

/** All sections in the order in which they are played, until a round is over. */
export function listSections(sheet: SongSheet, lastRound: number): Spot[] {
  const [, again] = splitSections(sheet)
  const rounds = again.length === 0 ? 0 : lastRound
  const spots = sheet.sections.map((section) => ({ section, bar: 0, round: 0 }))
  for (let round = 1; round <= rounds; round++) {
    spots.push(...again.map((section) => ({ section, bar: 0, round })))
  }
  return spots
}

/** The first bar of the section that comes after this one. */
export function findNext(
  sheet: SongSheet,
  { section, round }: Spot
): Spot | undefined {
  const next = sheet.sections[sheet.sections.indexOf(section) + 1]
  if (next) return { section: next, bar: 0, round }
  const [, [again]] = splitSections(sheet)
  return again && { section: again, bar: 0, round: round + 1 }
}
