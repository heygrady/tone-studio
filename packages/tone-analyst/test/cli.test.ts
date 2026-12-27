/** Runs the built `studio` command in a process of its own, as an agent does. */
import { spawnSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import '../src/webAudio.js'
import { readSession, record } from '@heygrady/tone-session'
import { afterAll, expect, it } from 'vite-plus/test'
import { toWav } from '../src/index.js'

const ONE_BASS = join(
  import.meta.dirname,
  '../../../library/sessions/one-bass.json'
)
const folder = mkdtempSync(join(tmpdir(), 'studio-'))
afterAll(() => rmSync(folder, { recursive: true }))

const studio = (...args: string[]) =>
  spawnSync(
    process.execPath,
    [join(import.meta.dirname, '../dist/cli.js'), ...args],
    { cwd: folder, encoding: 'utf8' }
  )

it('writes the same sound that the studio plays', async () => {
  const { session } = readSession(JSON.parse(readFileSync(ONE_BASS, 'utf8')))
  if (!session) throw new Error('the example cannot be read')
  const { mix, sampleRate } = await record(session)

  const { status, stdout } = studio('render', ONE_BASS)

  expect(status).toBe(0)
  expect(stdout).toBe('recordings/one-bass.wav\n')
  const file = readFileSync(join(folder, 'recordings/one-bass.wav'))
  expect(file.equals(toWav(mix, sampleRate))).toBe(true)
})

it('says what is wrong with a file, and stops with 1', () => {
  const file = join(folder, 'wrong.json')
  writeFileSync(file, '{ "tempo": 96, "clips": [] }')
  const { status, stderr } = studio('render', file)

  expect(status).toBe(1)
  expect(stderr).toBe(`${file}: rig is missing\n`)
  expect(studio('render', 'nowhere.json').stderr).toMatch(
    /^nowhere\.json: ENOENT/
  )
})

it('shows how it is used', () => {
  expect(studio('--help')).toMatchObject({
    status: 0,
    stdout: expect.stringContaining('studio render <file>'),
  })
  expect(studio('rendre', 'a.json').status).toBe(2)
  expect(studio('render', 'a.json', '--loud').status).toBe(1)
})
