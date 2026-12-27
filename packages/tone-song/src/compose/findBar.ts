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

/** Find a bar of the song. After the end of a sheet without `loop`, there is none. */
export function findBar(sheet: SongSheet, bar: number): Spot | undefined {
  const total = countBars(sheet)
  let inSheet = bar
  let round = 0
  if (bar >= total) {
    const target = sheet.sections.findIndex((s) => s.name === sheet.loop)
    if (target === -1) return
    const before = countBars({
      ...sheet,
      sections: sheet.sections.slice(0, target),
    })
    const looped = total - before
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
