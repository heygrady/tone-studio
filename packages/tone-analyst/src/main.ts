import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { basename, dirname, extname, join } from 'node:path'
import { parseArgs } from 'node:util'
import './webAudio.js'
import {
  readSession,
  record,
  type Session,
  songSession,
} from '@heygrady/tone-session'
import { RIGS } from '@heygrady/tone-session/rigs'
import { LIBRARY_FOLDER, readFolder } from '@heygrady/tone-song/files'
import { auditCatalog, formatScorecard } from './audit.js'
import { check } from './check.js'
import { tidy, writeVersion } from './folder.js'
import { toWav } from './wav.js'

const HELP = `studio check <file> [--out <folder>]     Records the music in a file, and reports how it sounds
studio render <file> [--out <file.wav>]  Only records it
studio audit [--bars <n>] [--rig <name>] [--out <folder>]  Audits all outrun sheets against hit targets
  --seed <word>  Another take of a song
  --bars <n>     Only the first bars of a song (default 16 for audit)
  --rig <name>   Rig to audit with (${Object.keys(RIGS).join(', ')})

Without --out it writes to recordings/, which git ignores. The oldest recordings
there are deleted when they are more than 200 MB in all.
A file is a song sheet (.txt, see packages/tone-song/docs/format.md) or a session
(.json: tempo, clips and rig, see packages/tone-session/README.md).
`

/** Where recordings go, seen from the folder in which the command runs. */
const RECORDINGS = 'recordings'
const MAX_BYTES = 200_000_000

/** Something that the person who runs the command can put right. */
class Mistake extends Error {}

interface Options {
  out?: string | undefined
  seed?: string | undefined
  bars?: string | undefined
  rig?: string | undefined
}

/** Has the first song in a text file composed, for the rig of its style. */
function readSong(path: string, { seed, bars }: Options): Session {
  const { library } = readFolder(join(LIBRARY_FOLDER, 'outrun'))
  const { sheets, problems, ...own } = readFolder(path, library)
  if (problems) throw new Mistake(problems)
  const [sheet] = sheets
  if (sheet === undefined) throw new Mistake(`${path}: there is no sheet in it`)
  const rig = RIGS[sheet.style]
  if (rig === undefined) {
    throw new Mistake(
      `${path}: there is no rig for the style ${sheet.style}, only for ${Object.keys(RIGS).join(', ')}`
    )
  }
  const count = bars === undefined ? undefined : Number(bars)
  if (count !== undefined && !(Number.isInteger(count) && count > 0)) {
    throw new Mistake(`--bars ${bars} is not a number of bars`)
  }
  return songSession(sheet, own.library, rig, { seed, bars: count })
}

async function readMusic(path: string, options: Options): Promise<unknown> {
  if (extname(path) === '.txt') return readSong(path, options)
  try {
    return JSON.parse(await readFile(path, 'utf8'))
  } catch (error) {
    throw new Mistake(
      `${path}: ${error instanceof Error ? error.message : error}`
    )
  }
}

const nameOf = (path: string) => basename(path, extname(path))

async function runRender(path: string, options: Options): Promise<number> {
  const { out = join(RECORDINGS, `${nameOf(path)}.wav`) } = options
  const { session, errors } = readSession(await readMusic(path, options))
  if (!session) {
    throw new Mistake(errors.map((error) => `${path}: ${error}`).join('\n'))
  }
  const { mix, sampleRate } = await record(session)
  await mkdir(dirname(out), { recursive: true })
  await writeFile(out, toWav(mix, sampleRate))
  console.log(out)
  return 0
}

async function runCheck(path: string, options: Options): Promise<number> {
  const { out = join(RECORDINGS, nameOf(path)) } = options
  const data = await readMusic(path, options)
  const { errors, files } = await writeVersion(out, (findBefore) =>
    check(nameOf(path), data, findBefore)
  )
  console.log(files.get('report.md'))
  console.log(`${out}: ${[...files.keys()].join(', ')}`)
  return errors.length > 0 ? 1 : 0
}

async function runAudit(options: Options): Promise<number> {
  const { out = join(RECORDINGS, 'audit') } = options
  const rigName = options.rig ?? 'outrun'
  const rig = RIGS[rigName]
  if (rig === undefined) {
    throw new Mistake(
      `--rig ${rigName} is not known; expected one of ${Object.keys(RIGS).join(', ')}`
    )
  }
  const bars = options.bars === undefined ? 16 : Number(options.bars)
  if (!(Number.isInteger(bars) && bars > 0)) {
    throw new Mistake(`--bars ${options.bars} is not a number of bars`)
  }
  const { library, sheets } = await import('@heygrady/tone-song/outrun')
  const audit = await auditCatalog(sheets, library, rig, {
    rigName,
    bars,
    seed: options.seed,
  })
  const scorecard = formatScorecard(audit)
  await mkdir(out, { recursive: true })
  await writeFile(join(out, 'scorecard.md'), scorecard)
  await writeFile(
    join(out, 'scorecard.json'),
    `${JSON.stringify(audit, null, 2)}\n`
  )
  console.log(scorecard)
  console.log(`${out}: scorecard.md, scorecard.json`)
  return audit.status === 'FAIL' ? 1 : 0
}

const COMMANDS: Record<
  string,
  (path: string, options: Options) => Promise<number>
> = { check: runCheck, render: runRender }

/** Runs the command, and returns its exit code. */
export async function main(args: string[]): Promise<number> {
  try {
    const { positionals, values } = parseArgs({
      args,
      allowPositionals: true,
      options: {
        out: { type: 'string' },
        seed: { type: 'string' },
        bars: { type: 'string' },
        rig: { type: 'string' },
        help: { type: 'boolean' },
      },
    })
    if (values.help) {
      console.log(HELP)
      return 0
    }
    const [name = '', file] = positionals
    if (name === 'audit') {
      const code = await runAudit(values)
      if (values.out === undefined) await tidy(RECORDINGS, MAX_BYTES)
      return code
    }
    const command = COMMANDS[name]
    if (command === undefined || file === undefined) {
      console.error(HELP)
      return 2
    }
    const code = await command(file, values)
    if (values.out === undefined) await tidy(RECORDINGS, MAX_BYTES)
    return code
  } catch (error) {
    // `parseArgs` throws a TypeError for an option that is not known.
    if (!(error instanceof Mistake || error instanceof TypeError)) throw error
    console.error(error.message)
    return error instanceof Mistake ? 1 : 2
  }
}
