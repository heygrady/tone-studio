import type { Section, Seed, SongSheet } from '../types.js'

/** Where a bar of the song is in its sheet. */
export interface Spot {
  section: Section
  /** The bar of the section, counted from 0 */
  bar: number
  /** How often the song has gone back to its `loop` section */
  round: number
}

/** The same, in music that can lead through several sheets. */
export interface Place extends Spot {
  sheet: SongSheet
  /** Every sheet has a seed of its own, so that two never make the same choices */
  seed: Seed
  /** The bar of the music at which this section starts */
  start: number
}

/** Finds a bar of the music. There is none after the end, or before the start. */
export type FindPlace = (bar: number) => Place | undefined

/** The bars of a sheet, from its first section to its last. */
export function countBars(sheet: SongSheet): number {
  return countAll(sheet.sections)
}

function countAll(sections: readonly Section[]): number {
  return sections.reduce((sum, section) => sum + section.bars, 0)
}

type Stop = Pick<Place, 'section' | 'sheet' | 'seed'>

/**
 * Lay out sheets one after the other. The first time, each is played from its start.
 * After that, each goes on from its `loop` section, over and over.
 *
 * @param isEndless - Whether a sheet without `loop` starts again too. If not, it ends
 */
export function layOut(
  sheets: readonly SongSheet[],
  seed: Seed,
  isEndless: boolean
): FindPlace {
  const list = (sections: (sheet: SongSheet) => Section[]): Stop[] =>
    sheets.flatMap((sheet, index) =>
      sections(sheet).map((section) => ({
        section,
        sheet,
        seed: index === 0 ? seed : `${seed}/${sheet.name}`,
      }))
    )
  const once = list(({ sections }) => sections)
  const again = list(({ sections, loop }) => {
    const target = sections.findIndex(({ name }) => name === loop)
    if (target === -1) return isEndless ? sections : []
    return sections.slice(target)
  })
  const [first, looped] = [once, again].map((stops) =>
    countAll(stops.map(({ section }) => section))
  ) as [number, number]

  return (bar) => {
    const isFirst = bar < first
    if (bar < 0 || (!isFirst && looped === 0)) return
    const round = isFirst ? 0 : 1 + Math.floor((bar - first) / looped)
    let start = isFirst ? 0 : first + (round - 1) * looped
    for (const stop of isFirst ? once : again) {
      const { bars } = stop.section
      if (bar < start + bars) return { ...stop, bar: bar - start, round, start }
      start += bars
    }
    return
  }
}

/** Find a bar of a song. After the end of a sheet without `loop`, there is none. */
export function findBar(sheet: SongSheet, bar: number): Spot | undefined {
  return layOut([sheet], sheet.seed, false)(bar)
}
