import { execFileSync } from 'node:child_process'

/**
 * Load a built entry in a fresh Node process, and list the files that came with
 * it. Run `yarn build` first.
 *
 * @param from - A folder of the package that asks: `import.meta.dirname`
 */
export const filesLoadedBy = (entry: string, from: string): string[] => {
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
    ['--input-type=module', '--eval', script],
    { cwd: from, encoding: 'utf8' }
  )
  return JSON.parse(output)
}
