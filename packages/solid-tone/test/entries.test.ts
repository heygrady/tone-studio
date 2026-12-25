import { execFileSync } from 'node:child_process'
import { expect, it } from 'vite-plus/test'

/**
 * Load a built entry in a fresh Node process, and list the files that came with
 * it. Run `yarn build` first.
 */
const filesLoadedBy = (entry: string): string[] => {
  const script = `
    import { registerHooks } from 'node:module'
    const files = []
    registerHooks({
      load(url, context, next) {
        files.push(url)
        return next(url, context)
      },
    })
    await import(${JSON.stringify(entry)})
    process.stdout.write(JSON.stringify(files))
  `
  const output = execFileSync(
    process.execPath,
    ['--conditions=browser', '--input-type=module', '--eval', script],
    { cwd: import.meta.dirname, encoding: 'utf8' }
  )
  return JSON.parse(output)
}
const isTone = (url: string) => url.includes('/node_modules/tone/')

it('the built main entry does not load Tone.js', () => {
  const files = filesLoadedBy('@heygrady/solid-tone')

  expect(files.some((url) => url.includes('/tone-core/dist/'))).toBe(true)
  expect(files.filter(isTone)).toEqual([])
})

it('the built components entry is what loads Tone.js', () => {
  const files = filesLoadedBy('@heygrady/solid-tone/components')

  expect(files.some(isTone)).toBe(true)
})
