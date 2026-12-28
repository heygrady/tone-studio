import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vite-plus/test'

describe('@heygrady/tone-dj entrypoints', () => {
  it('stays completely free of tone and solid-js imports', () => {
    const distFile = resolve(import.meta.dirname, '../dist/index.js')
    const code = readFileSync(distFile, 'utf8')
    expect(code).not.toMatch(/from\s+['"]tone['"]/)
    expect(code).not.toMatch(/from\s+['"]solid-js['"]/)
    expect(code).not.toMatch(/from\s+['"]@solidjs\//)
    expect(code).not.toMatch(/from\s+['"]valibot['"]/)
  })
})
