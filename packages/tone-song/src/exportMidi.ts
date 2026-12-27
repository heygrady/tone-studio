import { type Clip, PARTS, STEPS_PER_BAR } from '@heygrady/tone-midi'

/** Options for serializing composed `Clip[]` into a Standard MIDI File (`.mid`). */
export interface ExportMidiOptions {
  /** Tempo in BPM written to the conductor track. Defaults to `120`. */
  tempo?: number
  /** Song / sequence name stored in the conductor track. */
  name?: string
  /** Pulses per quarter note (ticks per beat). Defaults to `480`. */
  ppq?: number
}

function encodeVlq(value: number): number[] {
  const safe = Math.max(0, Math.round(value))
  const bytes = [safe & 0x7f]
  let rest = safe >> 7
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
  return Array.from(
    { length: text.length },
    (_, i) => text.charCodeAt(i) & 0x7f
  )
}

function metaEvent(type: number, data: readonly number[]): number[] {
  return [0xff, type, ...encodeVlq(data.length), ...data]
}

function buildTrackChunk(
  events: readonly { tick: number; bytes: number[] }[]
): number[] {
  const sorted = events.toSorted((a, b) => a.tick - b.tick)
  const body: number[] = []
  let prevTick = 0
  for (const event of sorted) {
    body.push(...encodeVlq(Math.max(0, event.tick - prevTick)), ...event.bytes)
    prevTick = Math.max(prevTick, event.tick)
  }
  body.push(0x00, 0xff, 0x2f, 0x00)
  return [...ascii('MTrk'), ...u32(body.length), ...body]
}

/**
 * Serialize composed `Clip[]` into a valid **Standard MIDI File (Format 1)** byte
 * buffer ready for download or import into Ableton Live, Logic Pro, or any DAW.
 *
 * - Track 0 is the conductor track (tempo + optional sequence name).
 * - Each active studio `Part` gets its own named track.
 * - `drums` are mapped to GM drum channel 10 (0-indexed channel `9`).
 * - Round-trips cleanly through `importMidiPattern`.
 */
export function exportMidi(
  clips: readonly Clip[],
  options: ExportMidiOptions = {}
): Uint8Array {
  const ppq = Math.max(24, Math.min(32_767, Math.round(options.ppq ?? 480)))
  const tempo = Math.max(20, Math.min(300, options.tempo ?? 120))
  const ticksPerStep = ppq / 4
  const usPerQuarter = Math.round(60_000_000 / tempo)

  const conductorEvents: Array<{ tick: number; bytes: number[] }> = [
    {
      tick: 0,
      bytes: metaEvent(0x51, [
        (usPerQuarter >> 16) & 0xff,
        (usPerQuarter >> 8) & 0xff,
        usPerQuarter & 0xff,
      ]),
    },
  ]
  if (options.name) {
    conductorEvents.push({
      tick: 0,
      bytes: metaEvent(0x03, ascii(options.name)),
    })
  }

  const tracks: number[][] = [buildTrackChunk(conductorEvents)]
  let nextChannel = 0

  for (const part of PARTS) {
    const partClips = clips.filter((clip) => clip.part === part)
    if (partClips.length === 0) continue

    const isDrum = part === 'drums'
    let channel: number
    if (isDrum) {
      channel = 9
    } else {
      if (nextChannel === 9) nextChannel += 1
      channel = nextChannel % 16
      nextChannel += 1
    }

    const events: Array<{ tick: number; bytes: number[] }> = [
      { tick: 0, bytes: metaEvent(0x03, ascii(part)) },
    ]

    let offsetSteps = 0
    for (const clip of partClips) {
      for (const note of clip.notes) {
        const startTick = Math.max(
          0,
          Math.round((offsetSteps + note.step) * ticksPerStep)
        )
        const endTick = Math.max(
          startTick + 1,
          Math.round((offsetSteps + note.step + note.length) * ticksPerStep)
        )
        const pitch = Math.min(127, Math.max(0, Math.round(note.note)))
        const velocity = Math.min(127, Math.max(1, Math.round(note.loudness)))
        events.push({ tick: endTick, bytes: [0x80 | channel, pitch, 0] })
        events.push({
          tick: startTick,
          bytes: [0x90 | channel, pitch, velocity],
        })
      }
      offsetSteps += clip.bars * STEPS_PER_BAR
    }

    // Order Note Off before Note On when sharing the exact same tick.
    events.sort((a, b) => {
      if (a.tick !== b.tick) return a.tick - b.tick
      const aType = (a.bytes[0] ?? 0) & 0xf0
      const bType = (b.bytes[0] ?? 0) & 0xf0
      if (aType === 0x80 && bType === 0x90) return -1
      if (aType === 0x90 && bType === 0x80) return 1
      return 0
    })

    tracks.push(buildTrackChunk(events))
  }

  const header = [
    ...ascii('MThd'),
    ...u32(6),
    ...u16(1),
    ...u16(tracks.length),
    ...u16(ppq),
  ]
  return new Uint8Array([...header, ...tracks.flat()])
}
