import type {
  InstrumentControl,
  SourceControl,
} from '@heygrady/tone-core/nodes'
import type { ToneAudioNode } from 'tone'
import { vi } from 'vite-plus/test'

// ─────────────────────────────────────────────────────────────
// Registry-level control mocks (for testing registry operations)
// ─────────────────────────────────────────────────────────────

export function createMockInstrumentControl(): InstrumentControl {
  return {
    triggerAttack: vi.fn(),
    triggerRelease: vi.fn(),
    triggerAttackRelease: vi.fn(),
    releaseAll: vi.fn(),
    setNote: vi.fn(),
    dispose: vi.fn(),
    setParam: vi.fn(),
    getParam: vi.fn(),
  }
}

export function createMockSourceControl(): SourceControl {
  return {
    start: vi.fn(),
    stop: vi.fn(),
    dispose: vi.fn(),
    setParam: vi.fn(),
    getParam: vi.fn(),
  }
}

// ─────────────────────────────────────────────────────────────
// Tone.js node mocks (for testing createInstrument/createSource)
// ─────────────────────────────────────────────────────────────

// Mock instrument node (monophonic)
export function createMockInstrument() {
  return {
    triggerAttack: vi.fn(),
    triggerRelease: vi.fn(),
    triggerAttackRelease: vi.fn(),
    setNote: vi.fn(),
    dispose: vi.fn(),
    connect: vi.fn(),
    disconnect: vi.fn(),
    volume: { value: 0 },
  } as unknown as ToneAudioNode & {
    triggerAttack: (
      note: string | number,
      time?: number,
      velocity?: number
    ) => void
    triggerRelease: (time?: number) => void
    triggerAttackRelease: (
      note: string | number,
      duration: string | number,
      time?: number,
      velocity?: number
    ) => void
    setNote?: (note: string | number, time?: number) => void
    volume?: { value: number }
  }
}

// Mock polyphonic instrument
export function createMockPolySynth() {
  return {
    triggerAttack: vi.fn(),
    triggerRelease: vi.fn(),
    triggerAttackRelease: vi.fn(),
    releaseAll: vi.fn(),
    setNote: vi.fn(),
    dispose: vi.fn(),
    connect: vi.fn(),
    disconnect: vi.fn(),
    volume: { value: 0 },
  } as unknown as ToneAudioNode & {
    triggerAttack: (
      note: string | number | Array<string | number>,
      time?: number,
      velocity?: number
    ) => void
    triggerRelease: (
      note: string | number | Array<string | number>,
      time?: number
    ) => void
    triggerAttackRelease: (
      note: string | number | Array<string | number>,
      duration: string | number,
      time?: number,
      velocity?: number
    ) => void
    releaseAll: (time?: number) => void
    volume?: { value: number }
  }
}

// Mock source node
export function createMockSource() {
  return {
    start: vi.fn(),
    stop: vi.fn(),
    dispose: vi.fn(),
    connect: vi.fn(),
    disconnect: vi.fn(),
    volume: { value: 0 },
    frequency: { value: 440 },
  } as unknown as ToneAudioNode & {
    start: (time?: number) => void
    stop: (time?: number) => void
    volume?: { value: number }
    frequency?: { value: number }
  }
}
