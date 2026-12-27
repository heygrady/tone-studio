import type { Place, Report } from './Problem.js'

export interface Word extends Place {
  text: string
}

/** A line such as `part: drums`. */
export interface Field {
  key: Word
  value: Word
}

/** A line such as `kick    X... X... X... X...`. */
export interface Row {
  label: Word
  groups: Word[]
}

/** A pattern, a progression or a sheet, before its lines are understood. */
export interface Block {
  start: Field
  lines: (Field | Row)[]
}

export const KINDS = ['pattern', 'progression', 'sheet']

const FIELD = /^(\s*)([A-Za-z_]+)(\s*:\s*)(.*?)\s*$/

function readLine(text: string, line: number): Field | Row | undefined {
  const [, indent = '', key, colon = '', value = ''] = FIELD.exec(text) ?? []
  if (key !== undefined) {
    const column = indent.length + 1
    return {
      key: { text: key, line, column, width: key.length },
      value: {
        text: value,
        line,
        column: column + key.length + colon.length,
        width: value.length,
      },
    }
  }
  const [label, ...groups] = [...text.matchAll(/\S+/g)].map((match) => ({
    text: match[0],
    line,
    column: match.index + 1,
    width: match[0].length,
  }))
  return label && { label, groups }
}

export function isField(line: Field | Row): line is Field {
  return 'key' in line
}

/** Take a text apart into its items. */
export function readBlocks(text: string, report: Report): Block[] {
  const blocks: Block[] = []
  let isLost = false
  for (const [index, source] of text.split(/\r?\n/).entries()) {
    const line = readLine(source, index + 1)
    if (!line) continue
    const first = isField(line) ? line.key : line.label

    if (/^(```|#|\/\/)/.test(first.text)) {
      const whole = { ...first, width: source.trim().length }
      if (first.text.startsWith('```')) {
        report(whole, 'a code fence is not part of the text', 'take it out')
      } else {
        report(whole, 'a remark here gets lost', 'write it as `note: …`')
      }
      continue
    }

    if (isField(line) && KINDS.includes(line.key.text)) {
      blocks.push({ start: line, lines: [] })
      continue
    }
    const block = blocks.at(-1)
    if (block) {
      block.lines.push(line)
    } else if (!isLost) {
      isLost = true
      report(
        { ...first, width: source.trim().length },
        'this belongs to nothing',
        'start with `pattern: name`, `progression: name` or `sheet: name`'
      )
    }
  }
  return blocks
}
