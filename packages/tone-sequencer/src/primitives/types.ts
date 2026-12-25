export type ToneTime = string | number

export interface NoteEvent {
  pitch: number | string // MIDI note (0-127) or Note Name ("C#4")
  time: ToneTime // Transport time or ticks
  duration: ToneTime // Duration
  velocity: number // 0-1 normalized (Tone.js standard)
  meta?: Record<string, unknown> // For articulation, channel, etc.
}

export interface NoteStream {
  events: NoteEvent[]
  barStart: number
  barEnd: number
}
