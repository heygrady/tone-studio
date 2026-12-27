/**
 * Convert a Standard MIDI File (`.mid`) into a `tone-song` `.txt` pattern:
 *
 *     node scripts/import-midi.ts path/to/file.mid --part drums --name my-groove-1
 *     node scripts/import-midi.ts path/to/bass.mid --part bass --key "A minor" --out bass.txt
 */

import { readFileSync, writeFileSync } from 'node:fs'
import { importMidiPattern } from '../dist/index.js'
import type { PatternPart } from '../dist/types.js'

const args = process.argv.slice(2)
const filePath = args.find((arg) => !arg.startsWith('--'))
if (!filePath) {
  console.error(
    'Usage: node scripts/import-midi.ts <file.mid> [--part drums|fill|bass|arp|lead] [--key "A minor"] [--name my-pattern-1] [--track 0] [--max-bars 8] [--out file.txt]'
  )
  process.exit(1)
}

const flag = (name: string): string | undefined => {
  const index = args.indexOf(`--${name}`)
  return index !== -1 ? args[index + 1] : undefined
}

const nameFlag = flag('name')
const keyFlag = flag('key')
const partFlag = flag('part') as Exclude<PatternPart, 'chords'> | undefined
const trackFlag = flag('track')
const maxBarsFlag = flag('max-bars')
const outPath = flag('out')

const data = readFileSync(filePath)
const result = importMidiPattern(data, {
  ...(nameFlag !== undefined ? { name: nameFlag } : {}),
  ...(partFlag !== undefined ? { part: partFlag } : {}),
  ...(keyFlag !== undefined ? { key: keyFlag } : {}),
  ...(trackFlag !== undefined ? { track: Number(trackFlag) } : {}),
  ...(maxBarsFlag !== undefined ? { maxBars: Number(maxBarsFlag) } : {}),
})

if (outPath) {
  writeFileSync(outPath, result.text, 'utf8')
  console.log(
    `Wrote ${result.pattern.name} (${result.pattern.bars.length} bars) to ${outPath}`
  )
} else {
  process.stdout.write(result.text)
}
