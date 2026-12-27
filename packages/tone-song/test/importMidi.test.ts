import { describe, expect, it } from 'vite-plus/test'
import { importMidiPattern, readItems, writeItem } from '../src/index.js'

interface TestNote {
  tick: number
  length: number
  channel: number
  note: number
  velocity: number
}

function encodeVlq(value: number): number[] {
  const bytes = [value & 0x7f]
  let rest = value >> 7
  while (rest > 0) {
    bytes.unshift((rest & 0x7f) | 0x80)
    rest >>= 7
  }
  return bytes
}

function u16(value: number): number[] {
  return [(value >> 8) & 0xff, value & 0xff]
}

function u32(value: number): number[] {
  return [
    (value >> 24) & 0xff,
    (value >> 16) & 0xff,
    (value >> 8) & 0xff,
    value & 0xff,
  ]
}

function ascii(text: string): number[] {
  return Array.from({ length: text.length }, (_, i) => text.charCodeAt(i))
}

function buildTrack(
  notes: readonly TestNote[],
  options: { name?: string; bpm?: number } = {}
): number[] {
  const events: Array<{ tick: number; bytes: number[] }> = []
  if (options.bpm !== undefined) {
    const us = Math.round(60_000_000 / options.bpm)
    events.push({
      tick: 0,
      bytes: [0xff, 0x51, 0x03, (us >> 16) & 0xff, (us >> 8) & 0xff, us & 0xff],
    })
  }
  if (options.name !== undefined) {
    const nameBytes = ascii(options.name)
    events.push({
      tick: 0,
      bytes: [0xff, 0x03, ...encodeVlq(nameBytes.length), ...nameBytes],
    })
  }
  for (const n of notes) {
    events.push({
      tick: n.tick,
      bytes: [0x90 | (n.channel & 0x0f), n.note & 0x7f, n.velocity & 0x7f],
    })
    events.push({
      tick: n.tick + n.length,
      bytes: [0x80 | (n.channel & 0x0f), n.note & 0x7f, 0],
    })
  }
  events.sort((a, b) => a.tick - b.tick)

  const body: number[] = []
  let prevTick = 0
  for (const event of events) {
    body.push(...encodeVlq(event.tick - prevTick), ...event.bytes)
    prevTick = event.tick
  }
  body.push(0x00, 0xff, 0x2f, 0x00)
  return [...ascii('MTrk'), ...u32(body.length), ...body]
}

function buildSmf(
  tracks: readonly number[][],
  format = 0,
  ppq = 480
): Uint8Array {
  const header = [
    ...ascii('MThd'),
    ...u32(6),
    ...u16(format),
    ...u16(tracks.length),
    ...u16(ppq),
  ]
  return new Uint8Array([...header, ...tracks.flat()])
}

describe('importMidiPattern', () => {
  it('imports GM drum tracks into round-trip-safe tone-song drum patterns', () => {
    const step = 120 // 480 PPQ / 4
    const midi = buildSmf([
      buildTrack(
        [
          { tick: 0, length: 60, channel: 9, note: 36, velocity: 118 }, // kick X
          { tick: 4 * step, length: 60, channel: 9, note: 36, velocity: 115 }, // kick X
          { tick: 4 * step, length: 60, channel: 9, note: 38, velocity: 110 }, // snare X
          { tick: 4 * step, length: 60, channel: 9, note: 39, velocity: 85 }, // clap x
          { tick: 2 * step, length: 60, channel: 9, note: 42, velocity: 45 }, // hat o
          { tick: 14 * step, length: 60, channel: 9, note: 46, velocity: 90 }, // open x
          { tick: 15 * step, length: 60, channel: 9, note: 48, velocity: 90 }, // tomhi x
          { tick: 16 * step, length: 60, channel: 9, note: 49, velocity: 112 }, // crash X (bar 2)
        ],
        { name: 'DMX Groove', bpm: 108 }
      ),
    ])

    const imported = importMidiPattern(midi, { name: 'dmx-test-1' })
    expect(imported.tempo).toBe(108)
    expect(imported.trackName).toBe('DMX Groove')
    expect(imported.pattern.part).toBe('drums')
    expect(imported.pattern.bars).toHaveLength(2)
    expect(imported.pattern.bars[0]?.kick).toBe('X...X...........')
    expect(imported.pattern.bars[0]?.snare).toBe('....X...........')
    expect(imported.pattern.bars[0]?.clap).toBe('....x...........')
    expect(imported.pattern.bars[0]?.hat).toBe('..o.............')
    expect(imported.pattern.bars[0]?.open).toBe('..............x.')
    expect(imported.pattern.bars[0]?.tomhi).toBe('...............x')
    expect(imported.pattern.bars[1]?.crash).toBe('X...............')

    const parsed = readItems(imported.text)
    expect(parsed.problems).toEqual([])
    expect(writeItem(parsed.items[0] ?? imported.pattern)).toBe(imported.text)
  })

  it('imports pitched bass tracks from Format 1 MIDI with key mapping, ties, and velocity', () => {
    const step = 120
    const metaTrack = buildTrack([], { bpm: 98 })
    const bassTrack = buildTrack(
      [
        {
          tick: 0,
          length: 4 * step,
          channel: 0,
          note: 45,
          velocity: 115,
        }, // A2 -> 1--- X
        {
          tick: 4 * step,
          length: 2 * step,
          channel: 0,
          note: 48,
          velocity: 85,
        }, // C3 -> 3-
        {
          tick: 6 * step,
          length: 2 * step,
          channel: 0,
          note: 52,
          velocity: 50,
        }, // E3 -> 5- o
        {
          tick: 8 * step,
          length: 4 * step,
          channel: 0,
          note: 57,
          velocity: 110,
        }, // A3 -> 8--- X
        {
          tick: 12 * step,
          length: 4 * step,
          channel: 0,
          note: 69,
          velocity: 90,
        }, // A4 -> 8--- ^
      ],
      { name: 'Synth Bass' }
    )
    const midi = buildSmf([metaTrack, bassTrack], 1)

    const imported = importMidiPattern(midi, {
      part: 'bass',
      key: 'A minor',
      name: 'midi-bass-1',
    })
    expect(imported.tempo).toBe(98)
    expect(imported.pattern.part).toBe('bass')
    expect(imported.pattern.in).toBe('key')
    expect(imported.pattern.bars).toHaveLength(1)
    expect(imported.pattern.bars[0]?.notes).toBe('1---3-5-8---8---')
    expect(imported.pattern.bars[0]?.loud).toBe('X.....o.X.......')
    expect(imported.pattern.bars[0]?.octave).toBe('............^...')

    const parsed = readItems(imported.text)
    expect(parsed.problems).toEqual([])
    expect(writeItem(parsed.items[0] ?? imported.pattern)).toBe(imported.text)
  })

  it('rejects invalid headers and empty MIDI tracks clearly', () => {
    expect(() => importMidiPattern(new Uint8Array([1, 2, 3]))).toThrow('MThd')
    const empty = buildSmf([buildTrack([])])
    expect(() => importMidiPattern(empty)).toThrow('No MIDI track')
  })
})
