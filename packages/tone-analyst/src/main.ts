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
import {
  assembleSongWithMotifs,
  type Library,
  reinterpretSheet,
  type SongSheet,
  STYLE_NAMES,
  type StyleName,
} from '@heygrady/tone-song'
import { LIBRARY_FOLDER, readFolder } from '@heygrady/tone-song/files'
import { outrunPack } from '@heygrady/tone-song/packs'
import { auditCatalog, formatScorecard } from './audit.js'
import { check } from './check.js'
import { tidy, writeVersion } from './folder.js'
import { DEFAULT_LABELS_FILE, readLabels, summarizeLabels } from './labels.js'
import { buildReviewPacket, loadTelemetryEntry } from './reviewPacket.js'
import { toWav } from './wav.js'

const HELP = `studio check <file> [--out <folder>]     Records the music in a file, and reports how it sounds
studio check --sheet <name> [--style <name>] [--rig <name>] [--bars <n>]
studio render <file> [--out <file.wav>]  Only records it
studio audit [--bars <n>] [--rig <name> | --all-rigs] [--out <folder>]  Audits all outrun sheets against hit targets
studio review-packet [--sheet <name> | --telemetry <file.jsonl>] [--index <n>] [--out <folder>]
studio labels [path]                     Summarizes music review labels (default ${DEFAULT_LABELS_FILE})
  --sheet <name>     Sheet name from the packed outrun library
  --style <name>     Re-interpret the sheet in a style (${STYLE_NAMES.join(', ')})
  --rig <name>       Rig to play with (${Object.keys(RIGS).join(', ')})
  --seed <word>      Another take of a song
  --bars <n>         Number of bars to render (default 16 for audit, 32 for review-packet)
  --from <bar>       Starting bar offset for review-packet (default 0)
  --raw              Disable studio production pipeline (raw clips and unmutated rig)
  --telemetry <file> JSONL telemetry file to reproduce for review-packet
  --index <n>        Entry index in telemetry JSONL (default -1, latest)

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
  sheet?: string | undefined
  style?: string | undefined
  seed?: string | undefined
  from?: string | undefined
  bars?: string | undefined
  rig?: string | undefined
  raw?: boolean | undefined
  'all-rigs'?: boolean | undefined
  telemetry?: string | undefined
  index?: string | undefined
}

function parseFrom(from: string | undefined): number {
  if (from === undefined) return 0
  const bar = Number(from)
  if (!(Number.isInteger(bar) && bar >= 0)) {
    throw new Mistake(`--from ${from} is not a non-negative bar number`)
  }
  return bar
}

function parseBars(bars: string | undefined): number | undefined {
  if (bars === undefined) return undefined
  const count = Number(bars)
  if (!(Number.isInteger(count) && count > 0)) {
    throw new Mistake(`--bars ${bars} is not a number of bars`)
  }
  return count
}

function parseStyle(style: string | undefined): StyleName | undefined {
  if (style === undefined) return undefined
  if ((STYLE_NAMES as readonly string[]).includes(style)) {
    return style as StyleName
  }
  throw new Mistake(
    `--style ${style} is not known; expected one of ${STYLE_NAMES.join(', ')}`
  )
}

function buildSongSession(
  sheet: SongSheet,
  library: Library,
  options: Options,
  label: string
): Session {
  const style = parseStyle(options.style)
  const effectiveSheet =
    style === undefined ? sheet : reinterpretSheet(sheet, style, { library })
  const rigName = options.rig ?? sheet.style
  const rig = RIGS[rigName]
  if (rig === undefined) {
    throw new Mistake(
      `${label}: there is no rig for ${rigName}, only for ${Object.keys(RIGS).join(', ')}`
    )
  }
  return songSession(effectiveSheet, library, rig, {
    seed: options.seed,
    bars: parseBars(options.bars),
    production: options.raw ? 'raw' : 'studio',
  })
}

/** Has the first song in a text file composed, for the rig of its style. */
function readSong(path: string, options: Options): Session {
  const { library } = readFolder(join(LIBRARY_FOLDER, 'outrun'))
  const { sheets, problems, ...own } = readFolder(path, library)
  if (problems) throw new Mistake(problems)
  const [sheet] = sheets
  if (sheet === undefined) throw new Mistake(`${path}: there is no sheet in it`)
  return buildSongSession(sheet, own.library, options, path)
}

async function readNamedSheet(
  sheetName: string,
  options: Options
): Promise<Session> {
  const { library, sheets } = await import('@heygrady/tone-song/outrun')
  const sheet = sheets.find((item) => item.name === sheetName)
  if (sheet === undefined) {
    throw new Mistake(
      `--sheet ${sheetName} is not known; expected one of ${sheets.map((item) => item.name).join(', ')}`
    )
  }
  return buildSongSession(sheet, library, options, sheetName)
}

async function readMusic(
  path: string | undefined,
  options: Options
): Promise<{ name: string; data: unknown }> {
  if (options.sheet !== undefined) {
    return {
      name: options.sheet,
      data: await readNamedSheet(options.sheet, options),
    }
  }
  if (path === undefined) {
    throw new Mistake('Give a file path or --sheet <name>')
  }
  if (extname(path) === '.txt') {
    return { name: nameOf(path), data: readSong(path, options) }
  }
  try {
    return {
      name: nameOf(path),
      data: JSON.parse(await readFile(path, 'utf8')),
    }
  } catch (error) {
    throw new Mistake(
      `${path}: ${error instanceof Error ? error.message : error}`
    )
  }
}

const nameOf = (path: string) => basename(path, extname(path))

async function runRender(
  path: string | undefined,
  options: Options
): Promise<number> {
  const { name, data } = await readMusic(path, options)
  const { out = join(RECORDINGS, `${name}.wav`) } = options
  const { session, errors } = readSession(data)
  if (!session) {
    throw new Mistake(
      errors.map((error) => `${path ?? name}: ${error}`).join('\n')
    )
  }
  const { mix, sampleRate } = await record(session)
  await mkdir(dirname(out), { recursive: true })
  await writeFile(out, toWav(mix, sampleRate))
  console.log(out)
  return 0
}

async function runCheck(
  path: string | undefined,
  options: Options
): Promise<number> {
  const { name, data } = await readMusic(path, options)
  const { out = join(RECORDINGS, name) } = options
  const { errors, files } = await writeVersion(out, (findBefore) =>
    check(name, data, findBefore)
  )
  console.log(files.get('report.md'))
  console.log(`${out}: ${[...files.keys()].join(', ')}`)
  return errors.length > 0 ? 1 : 0
}

async function runAudit(options: Options): Promise<number> {
  const { out = join(RECORDINGS, 'audit') } = options
  const bars = parseBars(options.bars) ?? 16
  const rigNames = options['all-rigs']
    ? Object.keys(RIGS)
    : [options.rig ?? 'outrun']

  const { library, sheets } = await import('@heygrady/tone-song/outrun')
  const audits = []
  for (const rigName of rigNames) {
    const rig = RIGS[rigName]
    if (rig === undefined) {
      throw new Mistake(
        `--rig ${rigName} is not known; expected one of ${Object.keys(RIGS).join(', ')}`
      )
    }
    audits.push(
      await auditCatalog(sheets, library, rig, {
        rigName,
        bars,
        seed: options.seed,
        production: options.raw ? 'raw' : 'studio',
      })
    )
  }

  const scorecard = audits.map(formatScorecard).join('\n')
  const payload = audits.length === 1 ? audits[0] : audits
  await mkdir(out, { recursive: true })
  await writeFile(join(out, 'scorecard.md'), scorecard)
  await writeFile(
    join(out, 'scorecard.json'),
    `${JSON.stringify(payload, null, 2)}\n`
  )
  console.log(scorecard)
  console.log(`${out}: scorecard.md, scorecard.json`)
  return audits.some((audit) => audit.status === 'FAIL') ? 1 : 0
}

async function runReviewPacket(options: Options): Promise<number> {
  const { library, sheets } = await import('@heygrady/tone-song/outrun')
  const telemetryData =
    options.telemetry !== undefined
      ? await loadTelemetryEntry(
          options.telemetry,
          options.index !== undefined ? Number(options.index) : -1
        )
      : undefined

  const sheetName = options.sheet ?? telemetryData?.sheet ?? 'nightdrive-1'
  const staticSheet = sheets.find((item) => item.name === sheetName)
  const style = parseStyle(options.style ?? telemetryData?.style)
  let effectiveSheet: SongSheet
  if (staticSheet !== undefined) {
    effectiveSheet =
      style === undefined
        ? staticSheet
        : reinterpretSheet(staticSheet, style, { library })
  } else if (telemetryData !== undefined) {
    const assembled = assembleSongWithMotifs(
      outrunPack,
      {
        name: sheetName,
        ...(style !== undefined && { style }),
        ...(telemetryData.form !== undefined && { form: telemetryData.form }),
        ...(telemetryData.key !== undefined && { key: telemetryData.key }),
        ...(telemetryData.tempo !== undefined && {
          tempo: telemetryData.tempo,
        }),
      },
      options.seed ?? telemetryData.seed ?? sheetName
    )
    effectiveSheet = assembled.sheet
  } else {
    throw new Mistake(
      `--sheet ${sheetName} is not known; expected one of ${sheets.map((item) => item.name).join(', ')}`
    )
  }
  const rigName = options.rig ?? telemetryData?.rig ?? effectiveSheet.style
  const rig = RIGS[rigName]
  if (rig === undefined) {
    throw new Mistake(
      `--rig ${rigName} is not known; expected one of ${Object.keys(RIGS).join(', ')}`
    )
  }
  const from = parseFrom(options.from)
  const bars = parseBars(options.bars) ?? 32
  const out = options.out ?? join(RECORDINGS, `review-${sheetName}`)
  const { files } = await buildReviewPacket({
    sheet: effectiveSheet,
    library,
    rig,
    rigName,
    seed: options.seed ?? telemetryData?.seed,
    from,
    bars,
    production: options.raw ? 'raw' : 'studio',
    outDir: out,
    name: `${sheetName}-${rigName}`,
    telemetry: telemetryData?.report,
  })
  console.log(files.get('review-packet.md'))
  console.log(`${out}: ${[...files.keys()].join(', ')}`)
  return 0
}

const COMMANDS: Record<
  string,
  (path: string | undefined, options: Options) => Promise<number>
> = { check: runCheck, render: runRender }

/** Runs the command, and returns its exit code. */
export async function main(args: string[]): Promise<number> {
  try {
    const { positionals, values } = parseArgs({
      args,
      allowPositionals: true,
      options: {
        out: { type: 'string' },
        sheet: { type: 'string' },
        style: { type: 'string' },
        seed: { type: 'string' },
        from: { type: 'string' },
        bars: { type: 'string' },
        rig: { type: 'string' },
        raw: { type: 'boolean' },
        'all-rigs': { type: 'boolean' },
        telemetry: { type: 'string' },
        index: { type: 'string' },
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
    if (name === 'review-packet') {
      const code = await runReviewPacket(values)
      if (values.out === undefined) await tidy(RECORDINGS, MAX_BYTES)
      return code
    }
    if (name === 'labels') {
      const labelsPath = file ?? DEFAULT_LABELS_FILE
      const labels = await readLabels(labelsPath)
      console.log(summarizeLabels(labels))
      return 0
    }
    const command = COMMANDS[name]
    if (
      command === undefined ||
      (file === undefined && values.sheet === undefined)
    ) {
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
