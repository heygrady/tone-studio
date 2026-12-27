import { type Clip, STEPS_PER_BAR } from '@heygrady/tone-midi'
import { composeTake } from '../compose/compose.js'
import { countBars } from '../compose/findBar.js'
import { findPhrase } from '../compose/phrases.js'
import { pickPatterns } from '../compose/pickPatterns.js'
import { BEATS_PER_BAR } from '../format/signs.js'
import { nameNote, readKey } from '../harmony/key.js'
import { layChords } from '../harmony/layChords.js'
import { findPattern } from '../makeLibrary.js'
import { moodAt } from '../moodAt.js'
import {
  type Library,
  MOODS,
  type PatternPart,
  type Section,
  type Seed,
  type SongSheet,
} from '../types.js'

/** Bars in one row of the overview, and in one row of a section. */
const OVERVIEW_BARS = 64
const SECTION_BARS = 8
const PARTS_SHOWN = ['drums', 'bass', 'chords', 'arp', 'lead'] as const

const LABEL = 11

/** What a part does in each bar of the song. */
interface PartBar {
  notes: number
  /** `.` silent, `x` as written, `*` varied, `f` a fill */
  sign: string
}

/** The steps, lengths and notes of each bar, to compare two takes. */
function splitBars(clip: Clip | undefined, bars: number): string[][] {
  const split: string[][] = Array.from({ length: bars }, () => [])
  for (const { step, length, note } of clip?.notes ?? []) {
    split[Math.floor(step / STEPS_PER_BAR)]?.push(`${step}/${length}/${note}`)
  }
  return split
}

function countStrikes(bar: readonly string[]): number {
  return new Set(bar.map((note) => note.split('/')[0])).size
}

function writeTime(sheet: SongSheet): string {
  const seconds = Math.round(
    (countBars(sheet) * BEATS_PER_BAR * 60) / sheet.tempo
  )
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
}

/** A row, without spaces at its end. */
function row(
  ...cells: readonly (readonly [string | number, number])[]
): string {
  return cells
    .map(([text, width]) => String(text).padEnd(width))
    .join('')
    .trimEnd()
}

/**
 * Show what a sheet becomes: which part plays in which bar, the chords by name,
 * how many notes there are, where the music varies and where the fills are.
 */
export function showSheet(
  sheet: SongSheet,
  library: Library,
  seed: Seed = sheet.seed
): string {
  const key = readKey(sheet.key)
  if (!key) throw new Error(`"${sheet.key}" is not a key such as "A minor"`)
  const total = countBars(sheet)
  const all = { from: 0, to: total }
  const clips = composeTake(sheet, library, seed, all, true)
  const asWritten = composeTake(sheet, library, seed, all, false)
  const findPick = pickPatterns(sheet, seed, total - 1)

  // The first bar of each section, and for each bar where it is and its fill.
  const starts: number[] = []
  const places: { section: Section; bar: number; isFill: boolean }[] = []
  for (const section of sheet.sections) {
    starts.push(places.length)
    for (let bar = 0; bar < section.bars; bar++) {
      const phrase = findPhrase(section, sheet.phrase, bar)
      const pick = findPick('fill', { section, bar, round: 0 }, phrase)
      const fill = pick && findPattern(library, pick.name)
      const isFill = !!fill && bar >= phrase.to - fill.bars.length
      places.push({ section, bar, isFill })
    }
  }

  const parts = new Map(
    PARTS_SHOWN.map((part) => {
      const played = splitBars(
        clips.find((clip) => clip.part === part),
        total
      )
      const written = splitBars(
        asWritten.find((clip) => clip.part === part),
        total
      )
      const bars = played.map((bar, index): PartBar => {
        const isVaried = bar.join() !== (written[index] ?? []).join()
        const isFill = part === 'drums' && places[index]?.isFill
        return {
          // A chord is one thing, however many notes it has. Drums are not.
          notes: part === 'drums' ? bar.length : countStrikes(bar),
          sign: isFill ? 'f' : isVaried ? '*' : bar.length > 0 ? 'x' : '.',
        }
      })
      return [part, bars] as const
    })
  )

  const lines = [
    `${sheet.name}   ${sheet.style}, ${sheet.key}, tempo ${sheet.tempo}, seed ${seed}`,
    `${total} bars, ${writeTime(sheet)}${sheet.loop === undefined ? '' : `, then on from ${sheet.loop}`}`,
    '',
  ]

  for (let from = 0; from < total; from += OVERVIEW_BARS) {
    const to = Math.min(total, from + OVERVIEW_BARS)
    // A name that is longer than its section is cut.
    const names = sheet.sections.map((section, i) => {
      const start = starts[i] ?? 0
      const visible = Math.min(to, start + section.bars) - Math.max(from, start)
      return visible > 0
        ? section.name.slice(0, Math.max(1, visible - 1)).padEnd(visible)
        : ''
    })
    const numbers: string[] = []
    for (let bar = from; bar < to; bar += SECTION_BARS) {
      numbers.push(String(bar + 1).padEnd(SECTION_BARS))
    }
    lines.push(row(['', LABEL], [names.join(''), 0]))
    lines.push(row(['bar', LABEL], [numbers.join(''), 0]))
    for (const [part, bars] of parts) {
      const signs = bars.slice(from, to).map((bar) => bar.sign)
      lines.push(row([part, LABEL], [signs.join(''), 0]))
    }
    for (const mood of MOODS) {
      const digits = places
        .slice(from, to)
        .map(({ section, bar }) =>
          Math.min(9, Math.floor(moodAt(section, mood, bar) * 10 + 1e-9))
        )
      lines.push(row([mood, LABEL], [digits.join(''), 0]))
    }
    lines.push('')
  }
  lines.push(
    'x plays as written, * ends differently, f fill, . silent. Moods from 0 to 9.',
    ''
  )

  for (const [index, section] of sheet.sections.entries()) {
    const start = starts[index] ?? 0
    const spans = layChords(section, key, library)
    const chordsOf = (bar: number): string =>
      spans
        .filter(
          ({ from, to }) =>
            from < (bar + 1) * STEPS_PER_BAR && to > bar * STEPS_PER_BAR
        )
        .map(({ chord }) => chord.name)
        .join(' ')
    const harmony = typeof section.harmony === 'string' ? section.harmony : ''

    // The patterns that the seed picked for some bars, in their order.
    const namesOf = (part: PatternPart, bars: readonly number[]): string => {
      const names = bars.flatMap((bar) => {
        const phrase = findPhrase(section, sheet.phrase, bar)
        const spot = { section, bar, round: 0 }
        return findPick(part, spot, phrase)?.name ?? []
      })
      return names.filter((n, i) => n !== names[i - 1]).join(', ')
    }
    const all = Array.from({ length: section.bars }, (_, bar) => bar)
    const width = Math.max(4, ...all.map((bar) => chordsOf(bar).length)) + 2

    // Wide enough for the longest names.
    const rows: number[][] = []
    for (let from = 0; from < section.bars; from += SECTION_BARS) {
      rows.push(all.slice(from, from + SECTION_BARS))
    }
    const shown = [...PARTS_SHOWN, 'fill'] as const
    const names = rows.flatMap((bars) => shown.map((p) => namesOf(p, bars)))
    const nameWidth =
      Math.max(harmony.length, ...names.map((name) => name.length)) + 2

    lines.push(`${section.name}, bars ${start + 1} to ${start + section.bars}`)
    for (const bars of rows) {
      const line = (
        label: string,
        name: string,
        cell: (bar: number) => string | number
      ): string =>
        row(
          [label, LABEL],
          [name, nameWidth],
          ...bars.map((bar) => [cell(bar), width] as const)
        )
      lines.push(line('bar', '', (bar) => start + bar + 1))
      lines.push(line('harmony', harmony, chordsOf))
      for (const [part, played] of parts) {
        const pattern = namesOf(part, bars)
        const count = (bar: number): string => {
          const { notes, sign } = played[start + bar] ?? { notes: 0, sign: '.' }
          return notes === 0 ? '.' : `${notes}${sign === 'x' ? '' : sign}`
        }
        if (pattern === '' && bars.every((bar) => count(bar) === '.')) continue
        lines.push(line(part, pattern, count))
        const fill = part === 'drums' ? namesOf('fill', bars) : ''
        if (fill !== '') lines.push(row(['fill', LABEL], [fill, 0]))
      }
    }
    lines.push('')
  }
  lines.push('The numbers are notes in the bar. A chord counts as one.')

  const name = (note: number): string => nameNote(note, key)
  const ranges = clips
    .filter((clip) => clip.part !== 'drums')
    .map(({ part, notes }) => {
      const pitches = notes.map(({ note }) => note)
      return `${part} ${name(Math.min(...pitches))} to ${name(Math.max(...pitches))}`
    })
  if (ranges.length > 0) lines.push(`Lowest and highest: ${ranges.join(', ')}.`)
  return `${lines.join('\n')}\n`
}
