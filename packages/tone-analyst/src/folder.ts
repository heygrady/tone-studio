import {
  mkdir,
  readdir,
  readFile,
  rename,
  rm,
  stat,
  writeFile,
} from 'node:fs/promises'
import { join } from 'node:path'
import type { Check, FindBefore, Version } from './check.js'

/** Inside the folder of a check: the last version that sounded different. */
const BEFORE = 'before'
/** What belongs to a version. A part has its own WAV beside these. */
const isOurs = (name: string) =>
  /^(report\.md|numbers\.json|(score|spectrum|before-after)\.png|\w+\.wav)$/.test(
    name
  )

const read = (path: string) => readFile(path).catch(() => undefined)
const list = (path: string) => readdir(path).catch((): string[] => [])

async function readVersion(folder: string): Promise<Version | undefined> {
  const [numbers, score, spectrum] = await Promise.all(
    ['numbers.json', 'score.png', 'spectrum.png'].map((name) =>
      read(join(folder, name))
    )
  )
  return numbers && score && spectrum
    ? { numbers: JSON.parse(numbers.toString()), score, spectrum }
    : undefined
}

/**
 * Writes the files of a check into a folder. If there is another version in it,
 * that one moves to `before`, and the new one is compared with it. The same
 * version again changes nothing.
 *
 * @param check - Makes the files
 */
export async function writeVersion(
  folder: string,
  check: (findBefore: FindBefore) => Promise<Check>
): Promise<Check> {
  const before = join(folder, BEFORE)
  let last: Version | undefined

  const result = await check(async (mix) => {
    const lastMix = await read(join(folder, 'mix.wav'))
    if (lastMix?.equals(mix)) return readVersion(before)
    last = await readVersion(folder)
    return last
  })
  if (last) {
    await rm(before, { recursive: true, force: true })
    await mkdir(before)
    for (const name of (await list(folder)).filter(isOurs)) {
      await rename(join(folder, name), join(before, name))
    }
  }
  await mkdir(folder, { recursive: true })
  for (const [name, content] of result.files) {
    await writeFile(join(folder, name), content)
  }
  return result
}

async function sizeOf(path: string): Promise<number> {
  const info = await stat(path)
  if (!info.isDirectory()) return info.size
  const sizes = await Promise.all(
    (await list(path)).map((name) => sizeOf(join(path, name)))
  )
  return sizes.reduce((sum, size) => sum + size, 0)
}

/**
 * Deletes the oldest things in a folder until the rest is small enough. The
 * newest one always stays.
 */
export async function tidy(folder: string, maxBytes: number): Promise<void> {
  const entries = await Promise.all(
    (await list(folder)).map(async (name) => {
      const path = join(folder, name)
      return {
        path,
        size: await sizeOf(path),
        time: (await stat(path)).mtimeMs,
      }
    })
  )
  let total = 0
  for (const { path, size } of entries.toSorted((a, b) => b.time - a.time)) {
    if (total > 0 && total + size > maxBytes) {
      await rm(path, { recursive: true })
    } else total += size
  }
}
