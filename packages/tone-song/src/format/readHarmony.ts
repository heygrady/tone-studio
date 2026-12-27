import { readChord } from '../harmony/chord.js'
import type { Key } from '../harmony/key.js'
import type { ChordBars } from '../types.js'
import type { Word } from './lines.js'
import type { Place, Report } from './Problem.js'

export const CHORDS_IN_BAR = [1, 2, 4]

/** Read chords such as `i | i VII | VI | V7`. */
export function readHarmony(
  value: Word,
  key: Key,
  report: Report
): ChordBars | undefined {
  let isRight = true
  const parts = value.text.split('|')
  const bars: ChordBars = []
  let column = value.column

  for (const [index, part] of parts.entries()) {
    const words = [...part.matchAll(/\S+/g)]
    const isEdge = index === 0 || index === parts.length - 1
    const at: Place = {
      line: value.line,
      column: column + (words[0]?.index ?? 0),
      width: Math.max(1, part.trim().length),
    }
    const bar = words.map((word) => word[0])

    if (bar.length > 0 || !isEdge) bars.push(bar)
    if (bar.length === 0 && !isEdge) {
      isRight = false
      report(
        at,
        `bar ${bars.length} of the harmony is empty`,
        'write the chord again if it goes on'
      )
    } else if (bar.length > 0 && !CHORDS_IN_BAR.includes(bar.length)) {
      isRight = false
      report(
        at,
        `bar ${bars.length} of the harmony has ${bar.length} chords, which are not equally long in 4 beats`,
        bar.length === 3
          ? `4 chords, one for each beat, such as \`${bar[0]} ${bar.join(' ')}\``
          : '1, 2 or 4 chords in a bar, and `|` between bars'
      )
    }

    for (const word of words) {
      const reading = readChord(word[0], key)
      if (reading.chord) continue
      isRight = false
      report(
        {
          line: value.line,
          column: column + word.index,
          width: word[0].length,
        },
        reading.wrong,
        reading.right
      )
    }
    column += part.length + 1
  }
  return isRight ? bars : undefined
}

export function writeHarmony(bars: ChordBars): string {
  return bars.map((bar) => bar.join(' ')).join(' | ')
}
