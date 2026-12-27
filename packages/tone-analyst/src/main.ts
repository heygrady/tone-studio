import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { basename, dirname, extname, join } from 'node:path'
import { parseArgs } from 'node:util'
import './webAudio.js'
import { readSession, record, type Session } from '@heygrady/tone-session'
import { toWav } from './wav.js'

const HELP = `studio render <file> [--out <file.wav>]   Records the music in a file

Without --out it writes to recordings/, which git ignores.
A file is a session: tempo, clips and rig. See packages/tone-session/README.md.
`

/** Where recordings go, seen from the folder in which the command runs. */
const RECORDINGS = 'recordings'

class WrongFile extends Error {}

async function readFileAsSession(path: string): Promise<Session> {
  let data: unknown
  try {
    data = JSON.parse(await readFile(path, 'utf8'))
  } catch (error) {
    throw new WrongFile(
      `${path}: ${error instanceof Error ? error.message : error}`
    )
  }
  const { session, errors } = readSession(data)
  if (session) return session
  throw new WrongFile(errors.map((error) => `${path}: ${error}`).join('\n'))
}

const nameOf = (path: string) => basename(path, extname(path))

async function render(
  path: string,
  out = join(RECORDINGS, `${nameOf(path)}.wav`)
) {
  const { mix, sampleRate } = await record(await readFileAsSession(path))
  await mkdir(dirname(out), { recursive: true })
  await writeFile(out, toWav(mix, sampleRate))
  console.log(out)
}

/** Runs the command, and returns its exit code. */
export async function main(args: string[]): Promise<number> {
  try {
    const { positionals, values } = parseArgs({
      args,
      allowPositionals: true,
      options: { out: { type: 'string' }, help: { type: 'boolean' } },
    })
    const [command, file] = positionals
    if (values.help) {
      console.log(HELP)
      return 0
    }
    if (command !== 'render' || file === undefined) {
      console.error(HELP)
      return 2
    }
    await render(file, values.out)
    return 0
  } catch (error) {
    if (!(error instanceof WrongFile) && !(error instanceof TypeError))
      throw error
    console.error(error.message)
    return 1
  }
}
