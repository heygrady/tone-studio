import { PARTS } from '@heygrady/tone-midi'
import type { Session } from '@heygrady/tone-session'
import { noteName } from './faults.js'
import { HIGH, LOW, type Measures, SILENCE } from './measure.js'

/** The numbers of the mix and of each part, by name. */
export type Numbers = Record<string, Measures>

const list = (lines: string[]) => lines.map((line) => `- ${line}`).join('\n')
const table = (head: string[], rows: string[][]) =>
  [head, head.map(() => '---'), ...rows]
    .map((cells) => `| ${cells.join(' | ')} |`)
    .join('\n')

const COLUMNS = [
  ['loudness', 'Loudness, LUFS'],
  ['loudest', 'Loudest moment, LUFS'],
  ['peak', 'Peak, dBFS'],
  ['low', 'Low, dB'],
  ['middle', 'Middle, dB'],
  ['high', 'High, dB'],
  ['width', 'Width, %'],
] as const satisfies ReadonlyArray<readonly [keyof Measures, string]>

const HOW_TO_READ = list([
  'Loudness is how loud people find it, on average and without pauses. 1 dB is just heard, and 10 dB is twice as loud.',
  `Low is below ${LOW} Hz, high is above ${HIGH} Hz, and middle is between them. The number is how far the range is below the whole sound: 0 is all of it.`,
  'Width is 0 for mono, and 50 for two different sounds left and right.',
  'A part is measured behind its fader, without the reverb. The mix has all.',
])

/** One number, and in brackets what changed. */
function cell(name: keyof Measures, now: Measures, before?: Measures) {
  const value = now[name]
  const text = value <= SILENCE ? 'silent' : value.toFixed(1)
  if (!before) return text
  const change = value - before[name]
  return Math.abs(change) < 0.05
    ? text
    : `${text} (${change > 0 ? '+' : ''}${change.toFixed(1)})`
}

export interface ReportParts {
  name: string
  errors: string[]
  observations: string[]
  session: Session
  numbers: Numbers
  /** The numbers of the version before */
  before?: Numbers | undefined
}

/** The report of the analyst, in Markdown. What matters most comes first. */
export function writeReport(report: ReportParts): string {
  const { name, errors, observations, session, numbers, before } = report
  const notes = PARTS.flatMap((part) => {
    const played = session.clips
      .filter((clip) => clip.part === part)
      .flatMap((clip) => clip.notes)
    const own = session.rig.parts[part]
    if (!own || played.length === 0) return []
    const heights = played.map(({ note }) => note)
    return [
      [
        part,
        own.profile,
        String(played.length),
        noteName(Math.min(...heights)),
        noteName(Math.max(...heights)),
      ],
    ]
  })

  return `${[
    `# ${name}`,
    errors.length > 0 ? `## Errors\n\n${list(errors)}` : 'No errors.',
    observations.length > 0 &&
      `## What stands out\n\nThese may be wrong, or just right.\n\n${list(observations)}`,
    `## How it sounds${before ? '\n\nIn brackets: the change since the version before.' : ''}`,
    table(
      ['', ...COLUMNS.map(([, title]) => title)],
      Object.entries(numbers).map(([row, measures]) => [
        row,
        ...COLUMNS.map(([column]) => cell(column, measures, before?.[row])),
      ])
    ),
    HOW_TO_READ,
    notes.length > 0 &&
      `## The notes\n\n${table(['Part', 'Sound', 'Notes', 'Lowest', 'Highest'], notes)}`,
  ]
    .filter(Boolean)
    .join('\n\n')}\n`
}

/** The report for a file that is not a session. */
export const writeRefusal = (name: string, errors: string[]): string =>
  `# ${name}\n\nThis file cannot be read, so nothing was recorded. The other files in this folder are from an earlier version.\n\n## Errors\n\n${list(errors)}\n`
