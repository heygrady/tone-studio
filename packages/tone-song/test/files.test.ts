import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import outrunBass from '@heygrady/tone-song/library/outrun/bass.txt?raw'
import { describe, expect, it } from 'vite-plus/test'
import { LIBRARY_FOLDER, readFolder } from '../src/files.js'
import { readItems, startSong, writeItems } from '../src/index.js'
import * as outrun from '../src/outrun.js'

const files = readdirSync(LIBRARY_FOLDER, { recursive: true, encoding: 'utf8' })
  .filter((name) => name.endsWith('.txt'))
  .toSorted()

describe('the library', () => {
  it.each(files)('is written as the tools write it: %s', (name) => {
    const text = readFileSync(join(LIBRARY_FOLDER, name), 'utf8')
    expect(writeItems(readItems(text).items)).toBe(text)
  })

  it('has nothing wrong in it', () => {
    const { problems, sheets } = readFolder(join(LIBRARY_FOLDER, 'outrun'))
    expect(problems).toBe('')
    expect(sheets.map(({ name }) => name)).toEqual(['sample-1'])
  })

  it('is packed as plain data for apps', () => {
    const { library, sheets } = readFolder(join(LIBRARY_FOLDER, 'outrun'))

    // If this fails: yarn workspace @heygrady/tone-song pack-music
    expect({ ...outrun }).toEqual({ library, sheets })
    expect(
      startSong(outrun.sheets, outrun.library, 1).compose({ from: 0, to: 16 })
    ).not.toEqual([])
  })

  it('can be loaded by a browser app, file by file', () => {
    expect(readItems(outrunBass).items.map(({ name }) => name)).toEqual([
      'roll-1',
      'octaves-1',
      'glide-1',
    ])
  })
})
