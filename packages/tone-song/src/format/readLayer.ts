import { findPattern } from '../makeLibrary.js'
import type { BarRange, Layer, Library, PatternPart } from '../types.js'
import type { Field, Word } from './lines.js'
import { choices } from './nearest.js'
import type { Report } from './Problem.js'
import { NAME, NAME_HELP } from './readFields.js'

/** `hook-1, call-1 bars 5 to 12`: some names, and the bars if they are not all. */
const LAYER = /^(.*?)(?:[\s,]+(bars\s+(\d+)\s+to\s+(\d+)))?$/

/** Words that people put between names instead of a comma. */
const JOINS = /^(or|and|then)$/

interface Lengths {
  /** The first bar of the section, counted from the start of the song */
  start: number
  bars: number | undefined
  phrase: number | undefined
}

/** What was probably meant by a text about bars that is not `bars 5 to 12`. */
function guessBars(text: string, bars: number | undefined): string {
  const [first, second] = text.match(/\d+/g) ?? []
  const last = String(bars ?? 16)
  if (first === undefined) return `bars 5 to ${last}`
  if (second !== undefined) return `bars ${first} to ${second}`
  return /\b(to|until|till|out)\b/.test(text)
    ? `bars 1 to ${first}`
    : `bars ${first} to ${last}`
}

function readNames(
  { value }: Field,
  text: string,
  bars: number | undefined,
  report: Report
): Word[] | undefined {
  const names: Word[] = []
  let isRight = true
  for (const match of text.matchAll(/[^,]+/g)) {
    const name = match[0].trim()
    const column =
      value.column +
      match.index +
      (match[0].length - match[0].trimStart().length)
    const word = { text: name, line: value.line, column, width: name.length }
    const [first = '', ...rest] = name.split(/\s+/)
    if (name === '') continue
    if (NAME.test(first) && rest.length > 0) {
      isRight = false
      const said = rest.join(' ')
      const isAboutBars = /\d|bar/.test(said) && !NAME.test(rest[0] ?? '')
      const isAboutPlace = /^(from|to|until|bars?|at|in|out|enters?)$/.test(
        rest[0] ?? ''
      )
      report(
        {
          ...word,
          column: column + name.length - said.length,
          width: said.length,
        },
        `\`${said}\` cannot be read`,
        isAboutBars || isAboutPlace
          ? `\`${first} ${guessBars(said, bars)}\`, counted from the start of the section`
          : `a comma between names: \`${[first, ...rest.filter((r) => !JOINS.test(r))].join(', ')}\``
      )
    } else if (!NAME.test(name)) {
      isRight = false
      report(word, `\`${name}\` cannot be a name`, NAME_HELP)
    } else if (names.some((other) => other.text === name)) {
      isRight = false
      report(word, `\`${name}\` is here twice`, 'each pattern once')
    } else {
      names.push(word)
    }
  }
  return isRight && names.length > 0 ? names : undefined
}

/** What a part plays in a section: `roll-1`, or `hook-1, call-1 bars 5 to 12`. */
export function readLayer(
  part: PatternPart,
  field: Field,
  { start, bars, phrase }: Lengths,
  library: Library | undefined,
  isBroken: (name: string) => boolean,
  report: Report
): Layer | undefined {
  const { value } = field
  const [, names = '', range, from = '', to = ''] = LAYER.exec(value.text) ?? []
  const words = readNames(field, names, bars, report)

  let heard: BarRange | undefined
  if (range !== undefined) {
    const place = {
      ...value,
      column: value.column + value.text.length - range.length,
      width: range.length,
    }
    heard = { from: Number(from) - 1, to: Number(to) }
    if (heard.from < 0 || heard.from >= heard.to) {
      report(
        place,
        `\`${range}\` are no bars`,
        `the first bar and the last one, such as \`bars 5 to ${bars ?? 16}\``
      )
    } else if (bars && heard.to > bars) {
      report(
        place,
        `\`${range}\` goes past the end, because the section has ${bars} bars`,
        heard.from >= start && heard.to <= start + bars && start > 0
          ? `\`bars ${heard.from - start + 1} to ${heard.to - start}\`, because bars count from 1 again in each section`
          : `bars from 1 to ${bars}. They count from 1 again in each section`
      )
    } else if (part === 'fill' && bars && phrase) {
      const ends = Array.from({ length: Math.ceil(bars / phrase) }, (_, i) =>
        Math.min(bars, (i + 1) * phrase)
      )
      const { from: first, to: last } = heard
      if (!ends.some((end) => end > first && end <= last)) {
        report(
          place,
          `no phrase ends in \`${range}\`, so the fill never plays`,
          `bars with the end of a phrase, which here is bar ${ends.join(', ')}`
        )
      }
    }
  }

  for (const word of words ?? []) {
    if (!library || isBroken(word.text)) continue
    const pattern = findPattern(library, word.text)
    const others = Object.values(library.patterns)
      .filter((p) => p.part === part)
      .map((p) => p.name)
    if (!pattern) {
      report(
        word,
        `there is no pattern \`${word.text}\``,
        `a pattern for ${part}: ${choices(word.text, others)}`
      )
    } else if (pattern.part !== part) {
      report(
        word,
        `\`${word.text}\` is a pattern for ${pattern.part}, not for ${part}`,
        `a pattern for ${part}: ${choices(word.text, others)}`
      )
    } else if (phrase && pattern.bars.length > phrase) {
      report(
        word,
        `\`${word.text}\` has ${pattern.bars.length} bars, and a phrase has ${phrase}`,
        `a pattern of up to ${phrase} bars, because it starts again with each phrase`
      )
    }
  }
  if (!words) return
  const patterns = words.map(({ text }) => text)
  return heard ? { patterns, bars: heard } : { patterns }
}
