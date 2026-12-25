/**
 * DrumRack/DrumPad Type Definitions
 *
 * Types for the drum rack system, which routes MIDI notes to individual
 * drum pads with support for choke groups.
 *
 * Domain: Body (The "Instrument")
 */

import type { JSX } from '@solidjs/web'

/**
 * MIDI note representation
 * Can be a note name ("C1", "D#2") or MIDI number (36, 38)
 */
export type MidiNote = string | number

/**
 * Choke group identifier
 * Pads in the same choke group will stop each other when triggered
 * (e.g., closed hi-hat stops open hi-hat)
 */
export type ChokeGroup = number | string

/**
 * Velocity range for velocity layers
 * [min, max] where 0 <= min < max <= 127
 */
export type VelocityRange = [number, number]

/**
 * Configuration for a single drum pad
 */
export interface DrumPadConfig {
  /** MIDI note that triggers this pad (e.g., "C1" for kick, "D1" for snare) */
  note: MidiNote

  /** Human-readable name for the pad */
  name?: string

  /** Choke group - pads in same group stop each other */
  chokeGroup?: ChokeGroup

  /** Whether this pad is enabled (default: true) */
  enabled?: boolean

  /** Volume offset in dB for this pad (default: 0) */
  volume?: number

  /** Pan position for this pad (-1 to 1, default: 0) */
  pan?: number
}

/**
 * Runtime state for a drum pad (managed by DrumRack)
 */
export interface DrumPadState {
  /** Unique ID for this pad instance */
  id: string

  /** Configuration for this pad */
  config: DrumPadConfig

  /** Whether the pad is currently playing */
  playing: boolean

  /** Current velocity (0-127) */
  velocity: number

  /** Last trigger time (Tone.now()) */
  lastTriggerTime: number
}

/**
 * MIDI note event for triggering drum pads
 */
export interface DrumNoteEvent {
  /** MIDI note (name or number) */
  note: MidiNote

  /** Velocity (0-127, default: 100) */
  velocity?: number

  /** Duration in Tone.js time format (e.g., "8n", 0.5) */
  duration?: string | number

  /** Scheduled time (default: Tone.now()) */
  time?: number
}

/**
 * Props for DrumRack component
 */
export interface DrumRackProps {
  /** Unique identifier for this drum rack */
  id?: string

  /** Display name for the rack */
  name?: string

  /** Master volume for the entire rack in dB */
  volume?: number

  /** Children (DrumPad components) */
  children?: JSX.Element
}

/**
 * Props for DrumPad component
 */
export interface DrumPadProps {
  /** MIDI note that triggers this pad (e.g., "C1", 36) */
  note: MidiNote

  /** Human-readable name for the pad */
  name?: string

  /** Choke group - pads in same group stop each other */
  chokeGroup?: ChokeGroup

  /** Whether this pad is enabled */
  enabled?: boolean

  /** Volume offset in dB for this pad */
  volume?: number

  /** Pan position (-1 to 1) */
  pan?: number

  /** Children (typically Sampler + Effects) */
  children?: JSX.Element
}

/**
 * Control interface for a DrumPad (registered in InstrumentRegistry)
 */
export interface DrumPadControl {
  /** Trigger the pad with optional velocity, duration, and scheduled time */
  trigger: (
    velocity?: number,
    duration?: string | number,
    time?: number
  ) => void

  /** Stop the pad (release) */
  stop: (time?: number) => void

  /** Choke the pad (immediate stop, used by choke groups) */
  choke: (time?: number) => void

  /** Get the pad's MIDI note */
  getNote: () => MidiNote

  /** Get the pad's choke group (if any) */
  getChokeGroup: () => ChokeGroup | undefined

  /** Check if pad is currently playing */
  isPlaying: () => boolean

  /** Dispose the pad */
  dispose: () => void
}

/**
 * Control interface for a DrumRack (registered in InstrumentRegistry)
 */
export interface DrumRackControl {
  /** Trigger a note (routes to appropriate pad) */
  trigger: (
    note: MidiNote,
    velocity?: number,
    duration?: string | number,
    time?: number
  ) => void

  /** Stop a note (routes to appropriate pad) */
  stop: (note: MidiNote, time?: number) => void

  /** Stop all playing pads */
  stopAll: (time?: number) => void

  /** Get all registered pads */
  getPads: () => Map<string, DrumPadControl>

  /** Get pad by MIDI note */
  getPadByNote: (note: MidiNote) => DrumPadControl | undefined

  /** Get pads in a choke group */
  getPadsByChokeGroup: (group: ChokeGroup) => DrumPadControl[]

  /** Dispose the rack */
  dispose: () => void
}

/**
 * Standard drum kit MIDI note mappings (General MIDI)
 * Reference: https://www.midi.org/specifications-old/item/gm-level-1-sound-set
 */
export const GM_DRUM_MAP = {
  // Kicks
  KICK_ACOUSTIC: 'B0', // 35
  KICK: 'C1', // 36

  // Snares
  SNARE_SIDE: 'C#1', // 37
  SNARE: 'D1', // 38
  CLAP: 'D#1', // 39
  SNARE_ELECTRIC: 'E1', // 40

  // Toms
  TOM_LOW_FLOOR: 'F1', // 41
  TOM_HIGH_FLOOR: 'G1', // 43
  TOM_LOW: 'A1', // 45
  TOM_LOW_MID: 'B1', // 47
  TOM_HIGH_MID: 'C2', // 48
  TOM_HIGH: 'D2', // 50

  // Hi-hats
  HIHAT_CLOSED: 'F#1', // 42
  HIHAT_PEDAL: 'G#1', // 44
  HIHAT_OPEN: 'A#1', // 46

  // Cymbals
  CRASH_1: 'C#2', // 49
  CRASH_2: 'E2', // 57
  RIDE: 'D#2', // 51
  RIDE_BELL: 'F2', // 53
  SPLASH: 'F#2', // 55
  CHINA: 'D2', // 52 (shared with TOM_HIGH in some mappings)

  // Percussion
  TAMBOURINE: 'F#2', // 54
  COWBELL: 'G#2', // 56
  VIBRASLAP: 'A2', // 58
  BONGO_HIGH: 'C3', // 60
  BONGO_LOW: 'C#3', // 61
  CONGA_HIGH_MUTE: 'D3', // 62
  CONGA_HIGH: 'D#3', // 63
  CONGA_LOW: 'E3', // 64
} as const

/**
 * Helper to convert MIDI note name to number
 */
export function noteToMidi(note: MidiNote): number {
  if (typeof note === 'number') {
    return note
  }

  // Parse note name (e.g., "C4", "F#1", "Bb3")
  const match = note.match(/^([A-Ga-g])([#b]?)(-?\d+)$/)
  if (!match) {
    throw new Error(`Invalid note name: ${note}`)
  }

  const letter = match[1]
  const accidental = match[2]
  const octaveStr = match[3]

  if (!letter || octaveStr === undefined) {
    throw new Error(`Invalid note name: ${note}`)
  }

  const octave = Number.parseInt(octaveStr, 10)

  // Note offsets from C
  const noteOffsets: Record<string, number> = {
    C: 0,
    D: 2,
    E: 4,
    F: 5,
    G: 7,
    A: 9,
    B: 11,
  }

  const baseOffset = noteOffsets[letter.toUpperCase()]
  if (baseOffset === undefined) {
    throw new Error(`Invalid note letter: ${letter}`)
  }

  let noteNum = baseOffset
  if (accidental === '#') noteNum += 1
  if (accidental === 'b') noteNum -= 1

  // MIDI note number: (octave + 1) * 12 + noteNum
  // C4 = 60, C1 = 36
  return (octave + 1) * 12 + noteNum
}

/**
 * Helper to convert MIDI number to note name
 */
export function midiToNote(midi: number): string {
  const noteNames = [
    'C',
    'C#',
    'D',
    'D#',
    'E',
    'F',
    'F#',
    'G',
    'G#',
    'A',
    'A#',
    'B',
  ]
  const octave = Math.floor(midi / 12) - 1
  const noteIndex = midi % 12
  return `${noteNames[noteIndex]}${octave}`
}

/**
 * Normalize a MIDI note to a consistent string key
 */
export function normalizeNote(note: MidiNote): string {
  const midi = typeof note === 'number' ? note : noteToMidi(note)
  return midiToNote(midi)
}
