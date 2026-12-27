import { appendFile, mkdir, readFile } from 'node:fs/promises'
import { dirname } from 'node:path'

/** Curated vocabulary of producer review tags for music label mining. */
export const MUSIC_TAGS = [
  'nightdrive',
  'great-hook',
  'great-groove',
  'lush-mix',
  'repetitive',
  'too-bright',
  'too-dark',
  'too-busy',
  'weak-drop',
] as const

export type MusicTag = (typeof MUSIC_TAGS)[number]

export type MusicVerdict = 'star' | 'up' | 'down'

export interface MusicLabel {
  id: string
  at: string
  reviewer: 'human' | 'agent'
  verdict: MusicVerdict
  tags: readonly string[]
  sheet: string
  style: string
  rig: string
  seed: number | string
  bar: number
  moods: Readonly<Partial<Record<string, number>>>
  note?: string | undefined
}

export const DEFAULT_LABELS_FILE = '.local/music-labels.jsonl'

/** Append a single label record as a JSONL line, creating parent dirs if needed. */
export async function appendLabel(
  file: string,
  label: MusicLabel
): Promise<void> {
  await mkdir(dirname(file), { recursive: true })
  await appendFile(file, `${JSON.stringify(label)}\n`, 'utf8')
}

/** Read all valid label records from a JSONL file. Returns `[]` if missing. */
export async function readLabels(file: string): Promise<MusicLabel[]> {
  let raw: string
  try {
    raw = await readFile(file, 'utf8')
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return []
    throw error
  }
  const labels: MusicLabel[] = []
  for (const line of raw.split('\n')) {
    const trimmed = line.trim()
    if (trimmed.length === 0) continue
    try {
      const parsed = JSON.parse(trimmed) as MusicLabel
      if (
        typeof parsed === 'object' &&
        parsed !== null &&
        typeof parsed.sheet === 'string' &&
        typeof parsed.verdict === 'string'
      ) {
        labels.push(parsed)
      }
    } catch {
      // Ignore partial or malformed lines.
    }
  }
  return labels
}

interface GroupStats {
  sheet: string
  style: string
  rig: string
  stars: number
  ups: number
  downs: number
  score: number
  tagCounts: Map<string, number>
}

/** Rank and summarize music review labels by sheet, style, and rig. */
export function summarizeLabels(labels: readonly MusicLabel[]): string {
  if (labels.length === 0) {
    return '# Music Review Labels\n\nNo labels recorded yet.\n'
  }

  const groups = new Map<string, GroupStats>()
  for (const label of labels) {
    const key = `${label.sheet}\0${label.style}\0${label.rig}`
    let stats = groups.get(key)
    if (stats === undefined) {
      stats = {
        sheet: label.sheet,
        style: label.style,
        rig: label.rig,
        stars: 0,
        ups: 0,
        downs: 0,
        score: 0,
        tagCounts: new Map(),
      }
      groups.set(key, stats)
    }
    if (label.verdict === 'star') {
      stats.stars += 1
      stats.score += 3
    } else if (label.verdict === 'up') {
      stats.ups += 1
      stats.score += 1
    } else if (label.verdict === 'down') {
      stats.downs += 1
      stats.score -= 2
    }
    for (const tag of label.tags) {
      stats.tagCounts.set(tag, (stats.tagCounts.get(tag) ?? 0) + 1)
    }
  }

  const ranked = [...groups.values()].toSorted(
    (a, b) =>
      b.score - a.score || b.stars - a.stars || a.sheet.localeCompare(b.sheet)
  )

  const lines = [
    `# Music Review Labels (${labels.length} total)`,
    '',
    '| Sheet | Style | Rig | ★ | 👍 | 👎 | Score | Top Tags |',
    '| --- | --- | --- | ---: | ---: | ---: | ---: | --- |',
  ]

  for (const row of ranked) {
    const topTags = [...row.tagCounts.entries()]
      .toSorted((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .slice(0, 3)
      .map(([tag, count]) => `${tag} (${count})`)
      .join(', ')
    lines.push(
      `| ${row.sheet} | ${row.style} | ${row.rig} | ${row.stars} | ${row.ups} | ${row.downs} | ${row.score} | ${topTags || '—'} |`
    )
  }

  return `${lines.join('\n')}\n`
}
