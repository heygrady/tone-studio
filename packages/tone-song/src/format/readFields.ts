import type { Field } from './lines.js'
import { choices } from './nearest.js'
import type { Report } from './Problem.js'

export const NAME = /^[a-z][a-z0-9]*(-[a-z0-9]+)*$/

export const NAME_HELP =
  'small letters, digits and `-`, starting with a letter, such as `drive-1`'

/** Put fields in order by their key, and report the ones that do not belong. */
export function readFields(
  fields: readonly Field[],
  keys: readonly string[],
  report: Report
): Map<string, Field> {
  const found = new Map<string, Field>()
  for (const field of fields) {
    const { key, value } = field
    const first = found.get(key.text)
    if (!keys.includes(key.text)) {
      report(
        key,
        `\`${key.text}\` does not belong here`,
        choices(key.text, keys)
      )
    } else if (first) {
      report(
        key,
        `\`${key.text}\` is here twice, first in line ${first.key.line}`,
        'keep one of them'
      )
    } else if (value.text === '') {
      report(
        key,
        `\`${key.text}\` says nothing`,
        `write something after \`${key.text}:\`, or take the line out`
      )
    } else {
      found.set(key.text, field)
    }
  }
  return found
}

/** A field that has to be a name. */
export function readName(field: Field, report: Report): string | undefined {
  if (NAME.test(field.value.text)) return field.value.text
  report(
    field.value.width > 0 ? field.value : field.key,
    `\`${field.value.text}\` cannot be a name`,
    NAME_HELP
  )
  return
}

/** A field that has to be a number from a range. */
export function readNumber(
  field: Field,
  [min, max]: readonly [number, number],
  report: Report
): number | undefined {
  const number = Number(field.value.text)
  if (Number.isInteger(number) && number >= min && number <= max) return number
  report(
    field.value,
    `\`${field.value.text}\` does not fit \`${field.key.text}\``,
    `a whole number from ${min} to ${max}`
  )
  return
}
