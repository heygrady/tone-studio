import { STEPS_PER_BAR } from '@heygrady/tone-midi'
import { countStep, hasNotes, isNote, MARK_ROWS } from '../format/signs.js'
import type { Pattern } from '../types.js'

/**
 * Say in words what a pattern has drawn, so that whoever wrote it can see whether
 * it is what was meant. Counting signs in a row goes wrong easily, and a list of
 * beats shows it.
 *
 * @example
 * drive-1, 1 bar for drums
 * bar 1
 *   kick   1 2 3 4
 *   snare  2 4
 *   hat    1+ 2+ 3+ 4+
 */
export function readBack(pattern: Pattern): string {
  const bars = pattern.bars.length
  const lines = [
    `${pattern.name}, ${bars} ${bars === 1 ? 'bar' : 'bars'} for ${pattern.part}`,
  ]
  for (const [index, bar] of pattern.bars.entries()) {
    lines.push(`bar ${index + 1}`)
    for (const [label, steps] of Object.entries(bar)) {
      if (MARK_ROWS.includes(label)) continue
      const starts: string[] = []
      for (let step = 0; step < STEPS_PER_BAR; step++) {
        const sign = steps[step] ?? '.'
        if (!isNote(sign)) continue
        const octave = { '^': ' up', v: ' down' }[bar['octave']?.[step] ?? '']
        const mark = hasNotes(pattern.part) ? bar['loud']?.[step] : sign
        const loud = { X: ' loud', o: ' soft' }[mark ?? '']
        const what = hasNotes(pattern.part) ? `=${sign}` : ''
        starts.push(`${countStep(step)}${what}${octave ?? ''}${loud ?? ''}`)
      }
      lines.push(`  ${label.padEnd(7)}${starts.join(', ') || 'silent'}`)
    }
  }
  return `${lines.join('\n')}\n`
}
