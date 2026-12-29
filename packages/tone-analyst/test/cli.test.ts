/** Runs the built `studio` command in a process of its own, as an agent does. */
import { spawnSync } from 'node:child_process'
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  utimesSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import '../src/webAudio.js'
import { readSession, record } from '@heygrady/tone-session'
import { LIBRARY_FOLDER } from '@heygrady/tone-song/files'
import { afterAll, describe, expect, it } from 'vite-plus/test'
import { tidy } from '../src/folder.js'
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

it(
  'writes the same sound that the studio plays',
  { timeout: 30_000 },
  async () => {
    const { session } = readSession(JSON.parse(readFileSync(ONE_BASS, 'utf8')))
    if (!session) throw new Error('the example cannot be read')
    const { mix, sampleRate } = await record(session)

    const { status, stdout } = studio('render', ONE_BASS)

    expect(status).toBe(0)
    expect(stdout).toBe('recordings/one-bass.wav\n')
    const file = readFileSync(join(folder, 'recordings/one-bass.wav'))
    expect(file.equals(toWav(mix, sampleRate))).toBe(true)
  }
)

describe('check', () => {
  const song = join(folder, 'song.json')
  const write = (level: number) => {
    const data = JSON.parse(readFileSync(ONE_BASS, 'utf8'))
    data.rig.master.level = level
    writeFileSync(song, JSON.stringify(data))
  }
  const inFolder = (path: string) =>
    readFileSync(join(folder, 'recordings/song', path))

  it(
    'reports, and keeps the version before to compare with',
    { timeout: 30_000 },
    () => {
      write(0)
      const first = studio('check', song)
      expect(first.status).toBe(0)
      expect(first.stdout).toContain('No errors.')
      expect(readdirSync(join(folder, 'recordings/song'))).toEqual([
        'bass.wav',
        'mix.wav',
        'numbers.json',
        'report.md',
        'score.png',
        'spectrum.png',
      ])
      const [report, mix] = [inFolder('report.md'), inFolder('mix.wav')]

      // The same again is not a new version.
      studio('check', song)
      expect(inFolder('report.md').equals(report)).toBe(true)
      expect(existsSync(join(folder, 'recordings/song/before'))).toBe(false)

      write(-6)
      expect(studio('check', song).stdout).toMatch(
        /mix \| -\d+\.\d \(-(5\.9|6\.0)\)/
      )
      expect(inFolder('before/mix.wav').equals(mix)).toBe(true)
      expect(inFolder('before-after.png').length).toBeGreaterThan(1000)
      const changed = inFolder('report.md')

      studio('check', song)
      expect(inFolder('report.md').equals(changed)).toBe(true)
      expect(inFolder('before/mix.wav').equals(mix)).toBe(true)
    }
  )

  it(
    'stops with 1 after an error, and still records',
    { timeout: 30_000 },
    () => {
      write(12)
      const { status, stdout } = studio('check', song, '--out', 'loud')

      expect(status).toBe(1)
      expect(stdout).toContain('The mix clips.')
      expect(existsSync(join(folder, 'loud/mix.wav'))).toBe(true)
    }
  )
})

it('plays a song sheet, and another take of it', { timeout: 30_000 }, () => {
  const song = join(LIBRARY_FOLDER, 'outrun/songs/sample-1.txt')
  const take = (seed: string) => {
    const args = ['--bars', '1', '--seed', seed, '--out', `${seed}.wav`]
    expect(studio('render', song, ...args).status).toBe(0)
    return readFileSync(join(folder, `${seed}.wav`))
  }

  expect(take('one').equals(take('two'))).toBe(false)
  expect(studio('render', song, '--bars', 'all').stderr).toContain(
    '--bars all is not a number of bars'
  )
})

it(
  'auditions a packed sheet by name with --sheet, --style, and --rig',
  { timeout: 30_000 },
  () => {
    const res = studio(
      'check',
      '--sheet',
      'nightdrive-1',
      '--style',
      'nightdrive',
      '--rig',
      'grid',
      '--bars',
      '2',
      '--out',
      'audition-nd'
    )
    expect(res.status).toBe(0)
    expect(res.stdout).toContain('# nightdrive-1')
    expect(existsSync(join(folder, 'audition-nd/mix.wav'))).toBe(true)
    expect(
      studio('check', '--sheet', 'nonexistent', '--bars', '1').status
    ).toBe(1)
    expect(
      studio('check', '--sheet', 'nightdrive-1', '--style', 'polka').status
    ).toBe(1)
  }
)

it('deletes the oldest recordings when there are too many', async () => {
  const many = join(folder, 'many')
  for (const [age, name] of ['new', 'older', 'oldest'].entries()) {
    mkdirSync(join(many, name), { recursive: true })
    writeFileSync(join(many, name, 'mix.wav'), Buffer.alloc(100))
    const time = new Date(2026, 0, 10 - age)
    utimesSync(join(many, name), time, time)
  }
  await tidy(many, 250)

  expect(readdirSync(many)).toEqual(['new', 'older'])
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
  expect(studio('render', 'a.json', '--loud').status).toBe(2)
})
