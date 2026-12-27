import { type Mood, MOODS, type Ramp, type SectionMoods } from '../types.js'
import type { Field, Word } from './lines.js'
import { choices } from './nearest.js'
import type { Report } from './Problem.js'

export const MOODS_EXAMPLE =
  '`moods: energy 0.5, density 0.8, tension 0.3, brightness 0.5, space 0.5, variation 0.3`'

export function isMood(name: string): name is Mood {
  return (MOODS as readonly string[]).includes(name)
}

const NUMBER = /^-?(\d+(\.\d*)?|\.\d+)$/

/** Words that belong to the numbers of a mood, and are not a name. */
const ABOUT_NUMBERS = /^(from|to|until|up|down|then|and)$/

/** The six moods of a section, such as `energy 0.3 to 0.8, density 1`. */
export function readMoods(
  field: Field,
  report: Report
): SectionMoods | undefined {
  const { value } = field
  const moods: Partial<SectionMoods> = {}
  let isRight = true
  const wrong: Report = (...problem) => {
    isRight = false
    report(...problem)
  }

  const words = [...value.text.matchAll(/[^\s,:=]+/g)].map((match): Word => ({
    text: match[0],
    line: value.line,
    column: value.column + match.index,
    width: match[0].length,
  }))
  const readLevel = (word: Word, name: string): number | undefined => {
    const number = Number(word.text)
    if (number >= 0 && number <= 1) return number
    wrong(
      word,
      `\`${word.text}\` is too ${number < 0 ? 'low' : 'high'} for \`${name}\``,
      'a number from 0 to 1'
    )
    return
  }

  let next = 0
  while (next < words.length) {
    const word = words[next++]
    if (!word) break
    const name = word.text
    if (NUMBER.test(name)) {
      wrong(
        word,
        `\`${name}\` belongs to no mood`,
        'the name of a mood, then its number'
      )
      continue
    }
    if (!isMood(name)) {
      wrong(word, `\`${name}\` is not a mood`, choices(name, MOODS))
    } else if (moods[name] !== undefined) {
      wrong(word, `\`${name}\` is here twice`, 'each of the six moods once')
    }

    // Everything up to the next name belongs to this mood.
    const said: Word[] = []
    for (let at = words[next]; at && !isMood(at.text); at = words[next]) {
      if (/^[a-z]+$/i.test(at.text) && !ABOUT_NUMBERS.test(at.text)) break
      said.push(at)
      next++
    }
    const [first, to, second] = said
    if (!first) {
      wrong(
        word,
        `\`${name}\` has no number`,
        `a number from 0 to 1, such as \`${name} 0.5\``
      )
    } else if (NUMBER.test(first.text) && !to) {
      const level = readLevel(first, name)
      if (isMood(name) && level !== undefined) moods[name] = level
    } else if (
      NUMBER.test(first.text) &&
      to?.text === 'to' &&
      second &&
      NUMBER.test(second.text) &&
      said.length === 3
    ) {
      const from = readLevel(first, name)
      const until = readLevel(second, name)
      if (isMood(name) && from !== undefined && until !== undefined) {
        const ramp: Ramp = { from, to: until }
        moods[name] = ramp
      }
    } else {
      const text = said.map((part) => part.text).join(' ')
      const last = said.at(-1) ?? first
      const [a = '0.3', b = a === '0.8' ? '0.3' : '0.8'] =
        text.match(/\d*\.?\d+/g) ?? []
      wrong(
        { ...first, width: last.column + last.width - first.column },
        `\`${text}\` is not a number for \`${name}\``,
        `\`${name} ${a}\`, or \`${name} ${a} to ${b}\` if it moves through the section`
      )
    }
  }

  const missing = MOODS.filter((mood) => moods[mood] === undefined)
  if (isRight && missing.length > 0) {
    wrong(
      field.key,
      `${missing.map((mood) => `\`${mood}\``).join(' and ')} ${missing.length === 1 ? 'is' : 'are'} missing`,
      `all six moods: ${MOODS_EXAMPLE}`
    )
  }
  if (!isRight) return
  // In a fixed order, so that the text is always the same.
  return Object.fromEntries(
    MOODS.map((mood) => [mood, moods[mood]])
  ) as SectionMoods
}
