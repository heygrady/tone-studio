import { expect, it } from 'vite-plus/test'
import { filesLoadedBy } from '../../../test/filesLoadedBy.ts'

it('lists the profiles without loading Tone.js', () => {
  const files = filesLoadedBy(
    '@heygrady/tone-rack/profiles',
    import.meta.dirname
  )

  expect(files.length).toBeGreaterThan(0)
  for (const file of files) {
    expect(file).toMatch(/\/tone-(rack|midi)\/dist\//)
  }
})
