import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, describe, expect, it } from 'vite-plus/test'
import {
  appendLabel,
  MUSIC_TAGS,
  type MusicLabel,
  readLabels,
  summarizeLabels,
} from '../src/labels.js'

const folder = mkdtempSync(join(tmpdir(), 'labels-'))
afterAll(() => rmSync(folder, { recursive: true }))

const sample = (overrides: Partial<MusicLabel> = {}): MusicLabel => ({
  id: 'lbl-1',
  at: '2026-12-27T00:00:00.000Z',
  reviewer: 'human',
  verdict: 'star',
  tags: ['nightdrive', 'great-hook'],
  sheet: 'nightdrive-1',
  style: 'nightdrive',
  rig: 'grid',
  seed: 42,
  bar: 16,
  moods: { energy: 0.65 },
  ...overrides,
})

describe('music review labels', () => {
  it('returns an empty list for a missing file and appends/reads JSONL cleanly', async () => {
    const file = join(folder, 'nested/music-labels.jsonl')
    expect(await readLabels(file)).toEqual([])

    const first = sample({ id: 'a', verdict: 'star' })
    const second = sample({
      id: 'b',
      verdict: 'down',
      sheet: 'forge-1',
      tags: ['too-busy'],
      note: 'Too frantic for cruising',
    })
    await appendLabel(file, first)
    await appendLabel(file, second)

    const loaded = await readLabels(file)
    expect(loaded).toEqual([first, second])
    expect(MUSIC_TAGS).toContain('nightdrive')
  })

  it('ranks sheets by score and summarizes top tags in Markdown', () => {
    const summary = summarizeLabels([
      sample({
        id: '1',
        sheet: 'forge-1',
        verdict: 'down',
        tags: ['too-busy'],
      }),
      sample({
        id: '2',
        sheet: 'nightdrive-1',
        verdict: 'star',
        tags: ['nightdrive', 'great-hook'],
      }),
      sample({
        id: '3',
        sheet: 'nightdrive-1',
        verdict: 'up',
        tags: ['nightdrive', 'lush-mix'],
      }),
    ])

    expect(summary).toContain('# Music Review Labels (3 total)')
    expect(summary.indexOf('nightdrive-1')).toBeLessThan(
      summary.indexOf('forge-1')
    )
    expect(summary).toContain('nightdrive (2)')
    expect(summary).toContain(
      '| nightdrive-1 | nightdrive | grid | 1 | 1 | 0 | 4 |'
    )
  })
})
