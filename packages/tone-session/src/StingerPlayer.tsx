import {
  createAudioEffect,
  useConnect,
  useUpstream,
} from '@heygrady/solid-tone/primitives'
import { disposeNode, safeRamp } from '@heygrady/tone-core/nodes'
import { clampMidiNote, midiToFrequency } from '@heygrady/tone-midi'
import type { JSX } from '@solidjs/web'
import { onCleanup, untrack } from 'solid-js'
import * as Tone from 'tone'
import {
  createStingerCooldown,
  type StingerKind,
  stingerNotes,
} from './stingers.js'

/** Imperative handle for triggering key-locked stingers directly. */
export interface StingerHandle {
  /**
   * Play a stinger in the current musical key. Returns `false` if blocked by
   * the per-kind cooldown.
   */
  play: (kind: StingerKind) => boolean
}

export interface StingerPlayerProps {
  /** Active musical key (e.g. `"A minor"` from `<Soundtrack onKeyChange={...} />`). */
  musicalKey?: string | undefined
  /**
   * Reactive trigger: increment `id` whenever a game event fires a stinger.
   * Alternatively use `ref` for imperative triggering.
   */
  trigger?: { readonly kind: StingerKind; readonly id: number } | undefined
  /** Output volume in dB. Default `-6`. */
  volume?: number | undefined
  /** Optional per-kind cooldown overrides, in milliseconds. */
  cooldowns?: Partial<Record<StingerKind, number>> | undefined
  /** Align stinger onset to the next 8th-note musical subdivision. Default `false`. */
  beatQuantize?: boolean | undefined
  /** Tempo in BPM used when `beatQuantize` is true. Default `120`. */
  tempo?: number | undefined
  /** Explicit quantization delay override in milliseconds. */
  quantizeDelayMs?: number | undefined
  /** Optional imperative handle callback. */
  ref?: ((handle: StingerHandle) => void) | undefined
}

/** Compute onset offset (in seconds) to align `nowSec` to the next 8th-note grid. */
export function nextSubdivisionOffsetSec(
  nowSec: number,
  tempo = 120,
  minDelaySec = 0.005
): number {
  const bpm = Math.max(40, Math.min(240, tempo))
  const subSec = 60 / bpm / 2
  const rem = ((nowSec % subSec) + subSec) % subSec
  const wait = subSec - rem
  return wait < minDelaySec ? wait + subSec : wait
}

/**
 * Key-locked melodic stinger voice connected to the surrounding audio node
 * (e.g. inside a game's music room). Warm PolySynth → lowpass filter → Volume.
 */
export function StingerPlayer(props: StingerPlayerProps): JSX.Element {
  const synth = new Tone.PolySynth(Tone.Synth, {
    oscillator: { type: 'triangle' },
    envelope: { attack: 0.01, decay: 0.24, sustain: 0.2, release: 0.45 },
  })
  const filter = new Tone.Filter({
    type: 'lowpass',
    frequency: 4200,
    Q: 0.8,
  })
  const output = new Tone.Volume(untrack(() => props.volume ?? -6))
  synth.chain(filter, output)

  useConnect(output, useUpstream())
  onCleanup(() => {
    for (const node of [synth, filter, output]) disposeNode(node)
  })

  let currentKey = untrack(() => props.musicalKey ?? 'A minor')
  const cooldown = createStingerCooldown(untrack(() => props.cooldowns))

  createAudioEffect(
    () => props.musicalKey ?? 'A minor',
    (key) => {
      currentKey = key
    }
  )

  createAudioEffect(
    () => props.volume ?? -6,
    (db) => {
      safeRamp(output.volume, db, 0.05)
    }
  )

  const play = (kind: StingerKind): boolean => {
    if (!cooldown.canPlay(kind)) return false
    const nowSec = Tone.now()
    const explicitMs = untrack(() => props.quantizeDelayMs)
    const quantize = untrack(() => props.beatQuantize === true)
    const bpm = untrack(() => props.tempo ?? 120)
    const offsetSec =
      explicitMs !== undefined
        ? Math.max(0.005, explicitMs / 1000)
        : quantize
          ? nextSubdivisionOffsetSec(nowSec, bpm)
          : 0.005
    const now = nowSec + offsetSec
    for (const note of stingerNotes(kind, currentKey)) {
      synth.triggerAttackRelease(
        midiToFrequency(clampMidiNote(note.midi)),
        note.duration,
        now + note.delay,
        note.velocity
      )
    }
    return true
  }

  untrack(() => props.ref)?.({ play })

  let lastTriggerId: number | undefined
  createAudioEffect(
    () => props.trigger,
    (trigger) => {
      if (trigger === undefined || trigger.id === lastTriggerId) return
      lastTriggerId = trigger.id
      play(trigger.kind)
    }
  )

  return null
}
