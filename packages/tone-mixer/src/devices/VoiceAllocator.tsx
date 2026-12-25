/**
 * VoiceAllocator - Polyphonic Voice Management
 *
 * Manages a pool of voice instances with configurable polyphony and
 * voice stealing strategies. Each voice gets a per-voice Gain wrapper
 * for click-free voice stealing via audio-rate gain ramping.
 *
 * Signal chain: voiceNode → gainNode → shared outputNode → parent
 *
 * VoiceAllocator registers itself as a InstrumentControl with the InstrumentRegistry,
 * allowing the Sequencer (or any other component) to trigger notes directly
 * via InstrumentRegistry.get(id)?.triggerAttack().
 *
 * Domain: Body (The "Instrument")
 */

import {
  AudioContext,
  registerInstrument,
  useConnect,
  useUpstream,
} from '@heygrady/solid-tone/primitives'
import type { InstrumentControl } from '@heygrady/tone-core/nodes'
import type { JSX } from '@solidjs/web'
import { onCleanup, untrack } from 'solid-js'
import type { ToneAudioNode } from 'tone'
import * as Tone from 'tone'
import type { VoiceAllocatorProps } from './props.js'
import { type Voice, VoicePool } from './VoicePool.js'

// Re-export props type for consumers
export type { VoiceAllocatorProps, VoiceStealMode } from './props.js'

/**
 * Voice factory function type
 */
export type VoiceFactory<T extends ToneAudioNode> = () => T

/**
 * Extended voice with a per-voice Gain wrapper for click-free stealing.
 */
interface AllocatorVoice<T extends ToneAudioNode> extends Voice<T> {
  gainNode: Tone.Gain
}

/**
 * Instrument interface for type-safe method calls
 */
interface InstrumentNode {
  triggerAttack(note: string | number, time?: number, velocity?: number): void
  triggerRelease(time?: number): void
  triggerAttackRelease(
    note: string | number,
    duration: string | number,
    time?: number,
    velocity?: number
  ): void
  setNote?(note: string | number, time?: number): unknown
}

function normalizeMidi(note: string | number): number {
  if (typeof note === 'number' && Number.isFinite(note)) {
    return Math.round(note)
  }
  return Math.round(Tone.Frequency(note).toMidi())
}

function normalizeTonePitch(note: string | number): string | number {
  if (typeof note === 'number' && Number.isFinite(note)) {
    // Sequencer numbers are MIDI notes; Tone instrument trigger APIs
    // interpret numeric values as Hz.
    return Tone.Frequency(Math.round(note), 'midi').toFrequency()
  }
  return note
}

/**
 * Check if a node has triggerAttack method (is an instrument)
 */
function isInstrument(
  node: ToneAudioNode
): node is ToneAudioNode & InstrumentNode {
  const n = node as ToneAudioNode & Partial<InstrumentNode>
  return (
    typeof n.triggerAttack === 'function' &&
    typeof n.triggerRelease === 'function'
  )
}

/**
 * Get the envelope release time from an instrument node.
 * Falls back to 0.5s if not determinable.
 */
function getEnvelopeRelease(node: ToneAudioNode): number {
  const n = node as unknown as { envelope?: { release?: number } }
  if (n.envelope && typeof n.envelope.release === 'number') {
    return n.envelope.release
  }
  return 0.5
}

/**
 * VoiceAllocator component props with voice factory
 */
export interface VoiceAllocatorWithFactoryProps<
  T extends ToneAudioNode,
> extends Omit<VoiceAllocatorProps, 'children'> {
  /** Factory function to create each voice instance */
  voiceFactory: VoiceFactory<T>
  /** Children (typically effects that chain from the allocator output) */
  children?: JSX.Element
}

/**
 * Polyphonic voice allocator with configurable stealing.
 *
 * VoiceAllocator manages multiple voice instances, handling note allocation,
 * voice stealing, and cleanup. It registers with InstrumentRegistry as a
 * InstrumentControl, allowing direct control via:
 *
 *   InstrumentRegistry.get('pad')?.triggerAttack('C4', time, 0.8)
 *
 * Each voice is wrapped in a Gain node. Voice stealing uses audio-rate
 * gain ramping (5ms fade-out, release, restore gain, play new note) to
 * eliminate clicks.
 *
 * @example
 * ```tsx
 * <VoiceAllocator
 *   id="chords"
 *   maxVoices={6}
 *   stealing="oldest"
 *   voiceFactory={() => new Tone.MonoSynth({ ... })}
 * />
 * ```
 */
export function VoiceAllocator<T extends ToneAudioNode>(
  props: VoiceAllocatorWithFactoryProps<T>
): JSX.Element {
  const stealMode = () => props.stealing ?? 'oldest'

  // The voices are made once. A new `maxVoices` does not change them.
  const { pool, outputNode, allocatorVoices } = untrack(() => {
    const count = props.maxVoices ?? 8
    const output = new Tone.Gain(1)

    const voices: AllocatorVoice<T>[] = Array.from(
      { length: count },
      (_, i) => {
        const node = props.voiceFactory()
        const gainNode = new Tone.Gain(1)
        node.connect(gainNode)
        gainNode.connect(output)
        return {
          id: `${props.id}-voice-${i}`,
          node,
          gainNode,
          status: 'free' as const,
        }
      }
    )

    const voicePool = new VoicePool<T>(voices as Voice<T>[])
    return { pool: voicePool, outputNode: output, allocatorVoices: voices }
  })

  useConnect(outputNode, useUpstream())

  // Helper to find the AllocatorVoice wrapper for a pool Voice
  function getAllocatorVoice(voice: Voice<T>): AllocatorVoice<T> | undefined {
    return allocatorVoices.find((av) => av.id === voice.id)
  }

  // ─────────────────────────────────────────────────────────────
  // InstrumentControl Methods
  // ─────────────────────────────────────────────────────────────

  // Per-note retrigger guard: track last trigger time per MIDI note to detect
  // epsilon-close duplicates caused by transport scheduling overlaps at section
  // boundaries. Without this, MonoSynth voices crash with "Start time must be
  // strictly greater than previous start time".
  const _lastNoteTriggerTime = new Map<number, number>()

  const triggerAttack = (
    note: string | number,
    time?: number,
    velocity?: number
  ): void => {
    const noteNum = normalizeMidi(note)
    const tonePitch = normalizeTonePitch(note)
    const now = time ?? Tone.now()

    // Retrigger guard: block epsilon-close duplicate triggers per note
    const lastTime = _lastNoteTriggerTime.get(noteNum) ?? -1
    if (now - lastTime < 0.001) {
      console.warn(
        `[tone-mixer:retrigger-guard] triggerAttack blocked id=${props.id} note=${note} time=${now} gap=${now - lastTime}`
      )
      return
    }
    _lastNoteTriggerTime.set(noteNum, now)

    const result = pool.allocate(noteNum, velocity ?? 1, now, stealMode())
    if (!result) return

    const { voice, stolen } = result
    const av = getAllocatorVoice(voice)

    if (stolen && av && isInstrument(voice.node)) {
      // Gain-based voice stealing
      const stealTime = now
      av.gainNode.gain.cancelScheduledValues(stealTime)
      av.gainNode.gain.setValueAtTime(av.gainNode.gain.value, stealTime)
      av.gainNode.gain.linearRampToValueAtTime(0, stealTime + 0.005)
      voice.node.triggerRelease(stealTime + 0.005)
      av.gainNode.gain.setValueAtTime(1, stealTime + 0.006)
      if (isInstrument(voice.node)) {
        voice.node.triggerAttack(tonePitch, stealTime + 0.006, velocity)
      }
    } else if (isInstrument(voice.node)) {
      voice.node.triggerAttack(tonePitch, time, velocity)
    }

    // triggerAttack without duration: expectedEndTime = Infinity
    voice.expectedEndTime = Number.POSITIVE_INFINITY
  }

  const triggerRelease = (note: string | number, time?: number): void => {
    const noteNum = normalizeMidi(note)
    const voice = pool.releaseNote(noteNum)
    if (!voice) return

    if (isInstrument(voice.node)) {
      voice.node.triggerRelease(time)
    }

    // Estimate when the voice will be silent
    const releaseEstimate = getEnvelopeRelease(voice.node)
    voice.expectedEndTime = (time ?? Tone.now()) + releaseEstimate
  }

  const triggerAttackRelease = (
    note: string | number,
    duration: string | number,
    time?: number,
    velocity?: number
  ): void => {
    const noteNum = normalizeMidi(note)
    const tonePitch = normalizeTonePitch(note)
    const now = time ?? Tone.now()

    // Retrigger guard: block epsilon-close duplicate triggers per note
    const lastTime = _lastNoteTriggerTime.get(noteNum) ?? -1
    if (now - lastTime < 0.001) {
      console.warn(
        `[tone-mixer:retrigger-guard] triggerAttackRelease blocked id=${props.id} note=${note} time=${now} gap=${now - lastTime}`
      )
      return
    }
    _lastNoteTriggerTime.set(noteNum, now)

    const result = pool.allocate(noteNum, velocity ?? 1, now, stealMode())
    if (!result) return

    const { voice, stolen } = result
    const av = getAllocatorVoice(voice)

    if (stolen && av && isInstrument(voice.node)) {
      // Gain-based voice stealing
      const stealTime = now
      av.gainNode.gain.cancelScheduledValues(stealTime)
      av.gainNode.gain.setValueAtTime(av.gainNode.gain.value, stealTime)
      av.gainNode.gain.linearRampToValueAtTime(0, stealTime + 0.005)
      voice.node.triggerRelease(stealTime + 0.005)
      av.gainNode.gain.setValueAtTime(1, stealTime + 0.006)
      voice.node.triggerAttackRelease(
        tonePitch,
        duration,
        stealTime + 0.006,
        velocity
      )
    } else if (isInstrument(voice.node)) {
      voice.node.triggerAttackRelease(tonePitch, duration, time, velocity)
    }

    // Compute expectedEndTime
    const durationSec = Tone.Time(duration).toSeconds()
    const releaseEstimate = getEnvelopeRelease(voice.node)
    voice.expectedEndTime = now + durationSec + releaseEstimate
  }

  const releaseAll = (time?: number): void => {
    const releasedVoices = pool.releaseAll()

    for (const voice of releasedVoices) {
      if (isInstrument(voice.node)) {
        voice.node.triggerRelease(time)
      }

      const releaseEstimate = getEnvelopeRelease(voice.node)
      voice.expectedEndTime = (time ?? Tone.now()) + releaseEstimate
    }
  }

  const setNote = (note: string | number, time?: number): void => {
    const tonePitch = normalizeTonePitch(note)
    for (const voice of pool.allVoices) {
      if (voice.status === 'active' && isInstrument(voice.node)) {
        if (voice.node.setNote) {
          voice.node.setNote(tonePitch, time)
        }
      }
    }
  }

  const setParam = (param: string, value: number, time?: number): void => {
    for (const voice of pool.allVoices) {
      const nodeWithSet = voice.node as unknown as Record<string, unknown>
      const paramObj = nodeWithSet[param]
      if (paramObj && typeof paramObj === 'object' && 'value' in paramObj) {
        const paramWithMethods = paramObj as unknown as {
          value: number
          setValueAtTime?: (v: number, t: number) => void
        }
        if (time !== undefined && paramWithMethods.setValueAtTime) {
          paramWithMethods.setValueAtTime(value, time)
        } else {
          paramWithMethods.value = value
        }
      }
    }
  }

  const getParam = (param: string): number | undefined => {
    const firstVoice = pool.allVoices[0]
    if (!firstVoice) return undefined

    const nodeWithGet = firstVoice.node as unknown as Record<string, unknown>
    const paramObj = nodeWithGet[param]
    if (paramObj && typeof paramObj === 'object' && 'value' in paramObj) {
      return (paramObj as { value: number }).value
    }
    return undefined
  }

  const dispose = (): void => {
    for (const av of allocatorVoices) {
      try {
        av.node.dispose()
      } catch {
        // Guard against already disposed
      }
      try {
        av.gainNode.dispose()
      } catch {
        // Guard against already disposed
      }
    }
    try {
      outputNode.dispose()
    } catch {
      // Guard against already disposed
    }
  }

  const control: InstrumentControl = {
    triggerAttack,
    triggerRelease,
    triggerAttackRelease,
    releaseAll,
    setNote,
    setParam,
    getParam,
    dispose,
  }

  onCleanup(() => control.dispose())
  registerInstrument(() => props.id, control)

  // Children connect to outputNode, so an effects chain works
  return <AudioContext value={outputNode}>{props.children}</AudioContext>
}
