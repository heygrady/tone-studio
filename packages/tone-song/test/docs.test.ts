import { readFileSync } from 'node:fs'
import { DRUM_VOICES } from '@heygrady/tone-midi'
import { describe, expect, it } from 'vite-plus/test'
import {
  formatProblems,
  makeLibrary,
  MOODS,
  PATTERN_PARTS,
  readItems,
  writeItems,
} from '../src/index.js'

const page = readFileSync(new URL('../docs/format.md', import.meta.url), 'utf8')
const examples = [...page.matchAll(/```text\n([\s\S]*?)```/g)].map(
  (match) => match[1] ?? ''
)
const { items } = readItems(examples.join('\n'))

describe('docs/format.md', () => {
  it.each(examples)(
    'has an example that is written as the tools write it: %#',
    (text) => {
      const reading = readItems(text, makeLibrary(items))
      expect(formatProblems(reading.problems, text)).toBe('')
      expect(writeItems(reading.items)).toBe(text)
    }
  )

  it('names every part, drum and mood', () => {
    for (const name of [...PATTERN_PARTS, ...DRUM_VOICES, ...MOODS]) {
      expect(page).toContain(`\`${name}\``)
    }
  })

  it('is short enough to be handed over whole', () => {
    expect(page.split(/\s+/).length).toBeLessThan(1500)
  })
})
