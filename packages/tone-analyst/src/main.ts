import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { basename, dirname, extname, join } from 'node:path'
import { parseArgs } from 'node:util'
import './webAudio.js'
import { readSession, record } from '@heygrady/tone-session'
import { check } from './check.js'
import { tidy, writeVersion } from './folder.js'
import { toWav } from './wav.js'

const HELP = `studio check <file> [--out <folder>]     Records the music in a file, and reports how it sounds
studio render <file> [--out <file.wav>]  Only records it

Without --out it writes to recordings/, which git ignores. The oldest recordings
there are deleted when they are more than 200 MB in all.
A file is a session: tempo, clips and rig. See packages/tone-session/README.md.
`

/** Where recordings go, seen from the folder in which the command runs. */
const RECORDINGS = 'recordings'
const MAX_BYTES = 200_000_000

/** Something that the person who runs the command can put right. */
class Mistake extends Error {}

async function readJson(path: string): Promise<unknown> {
  try {
    return JSON.parse(await readFile(path, 'utf8'))
  } catch (error) {
    throw new Mistake(
      `${path}: ${error instanceof Error ? error.message : error}`
    )
  }
}

const nameOf = (path: string) => basename(path, extname(path))

async function runRender(
  path: string,
  out = join(RECORDINGS, `${nameOf(path)}.wav`)
): Promise<number> {
  const { session, errors } = readSession(await readJson(path))
  if (!session) {
    throw new Mistake(errors.map((error) => `${path}: ${error}`).join('\n'))
  }
  const { mix, sampleRate } = await record(session)
  await mkdir(dirname(out), { recursive: true })
  await writeFile(out, toWav(mix, sampleRate))
  console.log(out)
  return 0
}

async function runCheck(
  path: string,
  out = join(RECORDINGS, nameOf(path))
): Promise<number> {
  const data = await readJson(path)
  const { errors, files } = await writeVersion(out, (findBefore) =>
    check(nameOf(path), data, findBefore)
  )
  console.log(files.get('report.md'))
  console.log(`${out}: ${[...files.keys()].join(', ')}`)
  return errors.length > 0 ? 1 : 0
}

const COMMANDS: Record<
  string,
  (path: string, out?: string) => Promise<number>
> = { check: runCheck, render: runRender }

/** Runs the command, and returns its exit code. */
export async function main(args: string[]): Promise<number> {
  try {
    const { positionals, values } = parseArgs({
      args,
      allowPositionals: true,
      options: { out: { type: 'string' }, help: { type: 'boolean' } },
    })
    if (values.help) {
      console.log(HELP)
      return 0
    }
    const [name = '', file] = positionals
    const command = COMMANDS[name]
    if (command === undefined || file === undefined) {
      console.error(HELP)
      return 2
    }
    const code = await command(file, values.out)
    if (values.out === undefined) await tidy(RECORDINGS, MAX_BYTES)
    return code
  } catch (error) {
    // `parseArgs` throws a TypeError for an option that is not known.
    if (!(error instanceof Mistake || error instanceof TypeError)) throw error
    console.error(error.message)
    return error instanceof Mistake ? 1 : 2
  }
}
