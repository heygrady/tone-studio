import { expect, it } from 'vite-plus/test'
import { filesLoadedBy } from '../../../test/filesLoadedBy.ts'

const isTone = (url: string) => url.includes('/node_modules/tone/')

it('the built main entry loads nothing else', () => {
  const files = filesLoadedBy(
    '@heygrady/tone-core',
    import.meta.dirname
  ).filter((url) => !url.startsWith('node:'))

  expect(files.length).toBeGreaterThan(1)
  for (const file of files) expect(file).toContain('/tone-core/dist/')
})

it('the built nodes entry is what loads Tone.js', () => {
  const files = filesLoadedBy('@heygrady/tone-core/nodes', import.meta.dirname)

  expect(files.some(isTone)).toBe(true)
})
