/** Something in a text that has to change before it can be used. */
export interface Problem {
  /** The line of the text, counted from 1 */
  line: number
  /** Where it is in the line, counted from 1 */
  column: number
  /** How many signs it covers */
  width: number
  /** The pattern, progression or sheet that it is in */
  item?: string
  /** What is wrong */
  wrong: string
  /** What would be right */
  right: string
}

/** Where in a text something is. */
export type Place = Pick<Problem, 'line' | 'column' | 'width'>

export type Report = (at: Place, wrong: string, right: string) => void

/**
 * Write problems so that they can be repaired without looking anything up: the
 * line itself, a mark under the place, what is wrong and what would be right.
 *
 * @param problems - From `readItems`
 * @param text - The text that was read
 * @param file - Its name, to put in front of each problem
 *
 * @example
 * drive-1, line 6: beat 2 of `snare` has 5 signs, and a beat has 4
 *     snare   .... X.... .... X...
 *                  ^^^^^
 *     right: one sign for each of 2 e + a
 */
export function formatProblems(
  problems: readonly Problem[],
  text: string,
  file?: string
): string {
  const lines = text.split(/\r?\n/)
  return problems
    .map(({ line, column, width, item, wrong, right }) => {
      const source = (lines[line - 1] ?? '').replaceAll('\t', ' ')
      const where = [file, item, `line ${line}`].filter(Boolean).join(', ')
      return [
        `${where}: ${wrong}`,
        `    ${source}`,
        `    ${' '.repeat(column - 1)}${'^'.repeat(Math.max(1, width))}`,
        `    right: ${right}`,
      ].join('\n')
    })
    .join('\n\n')
}
