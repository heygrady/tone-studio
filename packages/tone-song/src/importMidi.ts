import { type DrumVoice, STEPS_PER_BAR } from '@heygrady/tone-midi'
import { writeItem } from './format/writeItem.js'
import { keyOf } from './harmony/key.js'
import type { Pattern, PatternBar, PatternPart } from './types.js'

/** Options for converting a Standard MIDI File (`.mid`) into a `tone-song` pattern. */
export interface ImportMidiOptions {
  /** Pattern name (`[a-z0-9-]+`). Defaults to sanitized track name or `'imported-1'`. */
  name?: string
  /** Target part (`'drums'`, `'fill'`, `'bass'`, `'arp'`, `'lead'`). Defaults to `'drums'` if track uses GM channel 10, else `'bass'`. */
  part?: Exclude<PatternPart, 'chords'>
  /** Musical key for pitched parts (e.g. `'A minor'`, `'C major'`). Defaults to `'A minor'`. */
  key?: string
  /** Track index to import from Format 1 SMF files. Defaults to the first track with notes. */
  track?: number
  /** Maximum number of bars to keep. Defaults to `8`. */
  maxBars?: number
}

/** Result of importing a Standard MIDI File into a `tone-song` pattern. */
export interface ImportedMidiPattern {
  pattern: Pattern
  text: string
  /** First tempo meta event found in the file, in BPM, if present. */
  tempo?: number
  /** Track name meta event from the imported track, if present. */
  trackName?: string
}

interface RawNoteEvent {
  startTick: number
  endTick: number
  channel: number
  note: number
  velocity: number
}

interface ParsedTrack {
  name?: string
  notes: RawNoteEvent[]
  tempo?: number
}

const GM_DRUM_MAP: Readonly<Record<number, DrumVoice>> = {
  35: 'kick',
  36: 'kick',
  37: 'rim',
  38: 'snare',
  39: 'clap',
  40: 'snare',
  41: 'tomlo',
  42: 'hat',
  43: 'tomlo',
  44: 'hat',
  45: 'tommid',
  46: 'open',
  47: 'tommid',
  48: 'tomhi',
  49: 'crash',
  50: 'tomhi',
  51: 'ride',
  52: 'crash',
  53: 'ride',
  54: 'tamb',
  55: 'crash',
  56: 'cowbell',
  57: 'crash',
  59: 'ride',
  70: 'shaker',
}

function readU16(bytes: Uint8Array, offset: number): number {
  return ((bytes[offset] ?? 0) << 8) | (bytes[offset + 1] ?? 0)
}

function readU32(bytes: Uint8Array, offset: number): number {
  return (
    ((bytes[offset] ?? 0) * 0x1000000 +
      (((bytes[offset + 1] ?? 0) << 16) |
        ((bytes[offset + 2] ?? 0) << 8) |
        (bytes[offset + 3] ?? 0))) >>>
    0
  )
}

function readAscii(bytes: Uint8Array, offset: number, length: number): string {
  let out = ''
  for (let i = 0; i < length; i++) {
    out += String.fromCharCode(bytes[offset + i] ?? 0)
  }
  return out
}

function readVlq(
  bytes: Uint8Array,
  offset: number,
  end: number
): { value: number; next: number } {
  let value = 0
  let pos = offset
  while (pos < end) {
    const byte = bytes[pos] ?? 0
    pos += 1
    value = (value << 7) | (byte & 0x7f)
    if ((byte & 0x80) === 0) return { value, next: pos }
  }
  throw new Error('Unexpected end of MIDI variable-length quantity')
}

function sanitizeName(raw: string): string {
  const clean = raw
    .toLowerCase()
    .replaceAll(/[^a-z0-9-]+/g, '-')
    .replaceAll(/^-+|-+$/g, '')
  return clean || 'imported-1'
}

function parseSmf(bytes: Uint8Array): {
  division: number
  tracks: ParsedTrack[]
} {
  if (bytes.length < 14 || readAscii(bytes, 0, 4) !== 'MThd') {
    throw new Error('Not a valid Standard MIDI File (missing MThd header)')
  }
  const headerLength = readU32(bytes, 4)
  const format = readU16(bytes, 8)
  const trackCount = readU16(bytes, 10)
  const division = readU16(bytes, 12)
  if (format > 2) {
    throw new Error(`Unsupported MIDI format ${format}`)
  }
  if ((division & 0x8000) !== 0 || division === 0) {
    throw new Error('SMPTE MIDI time division is not supported')
  }

  let offset = 8 + headerLength
  const tracks: ParsedTrack[] = []

  for (let t = 0; t < trackCount; t++) {
    if (offset + 8 > bytes.length || readAscii(bytes, offset, 4) !== 'MTrk') {
      throw new Error(`Missing MTrk chunk header for track ${t}`)
    }
    const chunkLength = readU32(bytes, offset + 4)
    const end = Math.min(bytes.length, offset + 8 + chunkLength)
    let pos = offset + 8
    offset = end

    let tick = 0
    let runningStatus = 0
    let trackName: string | undefined
    let tempo: number | undefined
    const active = new Map<string, RawNoteEvent[]>()
    const notes: RawNoteEvent[] = []

    while (pos < end) {
      const delta = readVlq(bytes, pos, end)
      tick += delta.value
      pos = delta.next
      if (pos >= end) break

      let status = bytes[pos] ?? 0
      if ((status & 0x80) !== 0) {
        pos += 1
        if (status < 0xf0) runningStatus = status
      } else {
        if (runningStatus === 0) {
          throw new Error('MIDI running status used before any status byte')
        }
        status = runningStatus
      }

      if (status === 0xff) {
        const metaType = bytes[pos] ?? 0
        pos += 1
        const len = readVlq(bytes, pos, end)
        pos = len.next
        const dataEnd = Math.min(end, pos + len.value)
        if (metaType === 0x03 && trackName === undefined) {
          trackName = readAscii(bytes, pos, dataEnd - pos).trim()
        } else if (
          metaType === 0x51 &&
          dataEnd - pos >= 3 &&
          tempo === undefined
        ) {
          const usPerQuarter =
            ((bytes[pos] ?? 0) << 16) |
            ((bytes[pos + 1] ?? 0) << 8) |
            (bytes[pos + 2] ?? 0)
          if (usPerQuarter > 0) tempo = Math.round(60_000_000 / usPerQuarter)
        }
        pos = dataEnd
        continue
      }

      if (status === 0xf0 || status === 0xf7) {
        const len = readVlq(bytes, pos, end)
        pos = Math.min(end, len.next + len.value)
        continue
      }

      const type = status & 0xf0
      const channel = status & 0x0f
      const dataLength = type === 0xc0 || type === 0xd0 ? 1 : 2
      const data1 = bytes[pos] ?? 0
      const data2 = dataLength === 2 ? (bytes[pos + 1] ?? 0) : 0
      pos = Math.min(end, pos + dataLength)

      const key = `${channel}:${data1}`
      if (type === 0x90 && data2 > 0) {
        const stack = active.get(key) ?? []
        stack.push({
          startTick: tick,
          endTick: tick,
          channel,
          note: data1,
          velocity: data2,
        })
        active.set(key, stack)
      } else if (type === 0x80 || (type === 0x90 && data2 === 0)) {
        const stack = active.get(key)
        const open = stack?.shift()
        if (open) {
          notes.push({ ...open, endTick: Math.max(open.startTick + 1, tick) })
        }
      }
    }

    // Close any hanging notes cleanly at end of track.
    for (const stack of active.values()) {
      for (const open of stack) {
        notes.push({ ...open, endTick: Math.max(open.startTick + 1, tick) })
      }
    }

    notes.sort((a, b) => a.startTick - b.startTick || a.note - b.note)
    tracks.push({
      ...(trackName !== undefined ? { name: trackName } : {}),
      notes,
      ...(tempo !== undefined ? { tempo } : {}),
    })
  }

  return { division, tracks }
}

function velocityToDrumSign(velocity: number): 'X' | 'x' | 'o' {
  if (velocity >= 105) return 'X'
  if (velocity <= 55) return 'o'
  return 'x'
}

function velocityToLoudSign(velocity: number): 'X' | 'o' | '.' {
  if (velocity >= 105) return 'X'
  if (velocity <= 55) return 'o'
  return '.'
}

function quantizeStep(tick: number, ticksPerStep: number): number {
  return Math.max(0, Math.round(tick / ticksPerStep))
}

function buildDrumBars(
  notes: readonly RawNoteEvent[],
  ticksPerStep: number,
  barCount: number
): PatternBar[] {
  const totalSteps = barCount * STEPS_PER_BAR
  const usedVoices = new Set<DrumVoice>()
  const hits = new Map<DrumVoice, Array<'X' | 'x' | 'o' | '.'>>()

  for (const event of notes) {
    const voice = GM_DRUM_MAP[event.note]
    if (!voice) continue
    const step = quantizeStep(event.startTick, ticksPerStep)
    if (step >= totalSteps) continue
    usedVoices.add(voice)
    let row = hits.get(voice)
    if (!row) {
      row = Array.from({ length: totalSteps }, () => '.')
      hits.set(voice, row)
    }
    const sign = velocityToDrumSign(event.velocity)
    const existing = row[step]
    if (
      existing === '.' ||
      existing === undefined ||
      (existing === 'o' && sign !== 'o') ||
      (existing === 'x' && sign === 'X')
    ) {
      row[step] = sign
    }
  }

  const voices = [...usedVoices]
  if (voices.length === 0) {
    throw new Error('No supported General MIDI drum hits found in MIDI track')
  }

  const bars: PatternBar[] = []
  for (let bar = 0; bar < barCount; bar++) {
    const from = bar * STEPS_PER_BAR
    const to = from + STEPS_PER_BAR
    const barRow: PatternBar = {}
    for (const voice of voices) {
      const row = hits.get(voice)
      barRow[voice] = row
        ? row.slice(from, to).join('')
        : '.'.repeat(STEPS_PER_BAR)
    }
    bars.push(barRow)
  }
  return bars
}

function nearestScaleDegree(
  pitch: number,
  keyRoot: number,
  scale: readonly number[],
  baseOctave: number
): { digit: number; octave: -1 | 0 | 1 } {
  let best = { digit: 1, octave: 0 as -1 | 0 | 1, dist: Infinity }
  // Prefer the base octave (`0`) before shifting `-1`/`+1` on enharmonic octave ties.
  for (const oct of [0, -1, 1] as const) {
    const targetOct = baseOctave + oct
    for (let deg = 0; deg < 8; deg++) {
      const semitone = deg === 7 ? 12 : (scale[deg] ?? 0)
      const midi = targetOct * 12 + keyRoot + semitone
      const dist = Math.abs(midi - pitch)
      if (dist < best.dist) {
        best = { digit: deg + 1, octave: oct, dist }
      }
    }
  }
  return { digit: best.digit, octave: best.octave }
}

function buildPitchedBars(
  notes: readonly RawNoteEvent[],
  ticksPerStep: number,
  barCount: number,
  keyText: string
): PatternBar[] {
  const key = keyOf({ key: keyText })
  const totalSteps = barCount * STEPS_PER_BAR

  const quantized = notes
    .map((event) => {
      const start = quantizeStep(event.startTick, ticksPerStep)
      const rawEnd = quantizeStep(event.endTick, ticksPerStep)
      const end = Math.min(totalSteps, Math.max(start + 1, rawEnd))
      return {
        start,
        end,
        note: event.note,
        velocity: event.velocity,
      }
    })
    .filter((event) => event.start < totalSteps)
    .toSorted((a, b) => a.start - b.start || b.note - a.note)

  if (quantized.length === 0) {
    throw new Error('No pitched notes found in MIDI track')
  }

  // Pick a monophonic top/primary line (one note per start step).
  const mono: typeof quantized = []
  for (const event of quantized) {
    const prev = mono.at(-1)
    if (prev && prev.start === event.start) continue
    if (prev && prev.end > event.start) {
      prev.end = event.start
    }
    mono.push({ ...event })
  }

  const pitches = mono.map((e) => e.note).toSorted((a, b) => a - b)
  const median = pitches[Math.floor(pitches.length / 2)] ?? 48
  const baseOctave = Math.floor((median - key.root) / 12)

  const grid = Array.from({ length: totalSteps }, () => '.')
  const octGrid = Array.from({ length: totalSteps }, () => '.')
  const loudGrid = Array.from({ length: totalSteps }, () => '.')

  for (const event of mono) {
    const mapped = nearestScaleDegree(
      event.note,
      key.root,
      key.scale,
      baseOctave
    )
    grid[event.start] = String(mapped.digit)
    if (mapped.octave > 0) octGrid[event.start] = '^'
    else if (mapped.octave < 0) octGrid[event.start] = 'v'
    loudGrid[event.start] = velocityToLoudSign(event.velocity)
    for (let s = event.start + 1; s < event.end; s++) {
      grid[s] = '-'
    }
  }

  const bars: PatternBar[] = []
  for (let bar = 0; bar < barCount; bar++) {
    const from = bar * STEPS_PER_BAR
    const to = from + STEPS_PER_BAR
    const row: PatternBar = { notes: grid.slice(from, to).join('') }
    const octave = octGrid.slice(from, to).join('')
    const loud = loudGrid.slice(from, to).join('')
    if (octave.includes('^') || octave.includes('v')) row.octave = octave
    if (loud.includes('X') || loud.includes('o')) row.loud = loud
    bars.push(row)
  }
  return bars
}

/**
 * Parse a Standard MIDI File (`.mid`, Format 0 or 1) into a valid `tone-song`
 * `Pattern` quantized onto the 16-step grid, along with its canonical `.txt`
 * serialization produced by `writeItem`.
 */
export function importMidiPattern(
  data: Uint8Array | ArrayBuffer,
  options: ImportMidiOptions = {}
): ImportedMidiPattern {
  const bytes = data instanceof Uint8Array ? data : new Uint8Array(data)
  const { division, tracks } = parseSmf(bytes)
  const ticksPerStep = division / 4
  const tempo = tracks.find((track) => track.tempo !== undefined)?.tempo

  const selected =
    options.track !== undefined
      ? tracks[options.track]
      : tracks.find((track) => track.notes.length > 0)
  if (!selected || selected.notes.length === 0) {
    throw new Error('No MIDI track with note events found')
  }

  const isGmDrumChannel = selected.notes.every((note) => note.channel === 9)
  const part = options.part ?? (isGmDrumChannel ? 'drums' : 'bass')
  const isDrumPart = part === 'drums' || part === 'fill'

  const maxTick = selected.notes.reduce(
    (max, event) =>
      Math.max(max, isDrumPart ? event.startTick + 1 : event.endTick),
    0
  )
  const rawSteps = Math.max(1, Math.ceil(maxTick / ticksPerStep))
  const maxBars = Math.max(1, options.maxBars ?? 8)
  const barCount = Math.min(
    maxBars,
    Math.max(1, Math.ceil(rawSteps / STEPS_PER_BAR))
  )

  const name = sanitizeName(
    options.name ?? selected.name ?? `imported-${part}-1`
  )
  const bars = isDrumPart
    ? buildDrumBars(selected.notes, ticksPerStep, barCount)
    : buildPitchedBars(
        selected.notes,
        ticksPerStep,
        barCount,
        options.key ?? 'A minor'
      )

  const pattern: Pattern = {
    kind: 'pattern',
    name,
    part,
    ...(isDrumPart ? {} : { in: 'key' as const }),
    note: `Imported from MIDI (${barCount} bar${barCount === 1 ? '' : 's'}).`,
    bars,
  }

  return {
    pattern,
    text: writeItem(pattern),
    ...(tempo !== undefined ? { tempo } : {}),
    ...(selected.name !== undefined ? { trackName: selected.name } : {}),
  }
}
