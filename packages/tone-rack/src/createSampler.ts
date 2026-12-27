import { disposeNode, safeRamp, withoutRamps } from '@heygrady/tone-core/nodes'
import { clampMidiNote, midiToFrequency } from '@heygrady/tone-midi'
import * as Tone from 'tone'
import { createColor } from './createColor.js'
import type { Instrument } from './Instrument.js'
import { KNOBS, type Knob, PLAIN_KNOBS } from './knobs.js'
import { rightNow } from './rightNow.js'

/** `tone` moves the lowpass filter this far up and down, in cents: two octaves. */
const TONE_REACH = 2400
/** `decay` scales release time by this factor at extremes. */
const DECAY_REACH = 4
/** What is lower than this stays mono in the center, in Hz. */
const WIDE_FROM = 180
/** `space` adds this much stereo chorus width. */
const SPACE_REACH = 1.35

/** Configuration for a `Tone.Sampler`-backed instrument in the live room. */
export interface SamplerOptions {
  /** Sample map keyed by note name (e.g. `'C4'`, `'A3'`) or MIDI pitch string. */
  urls: Record<string, string | AudioBuffer>
  /** Optional base URL prepended to string entries in `urls`. */
  baseUrl?: string
  /** Playable MIDI note range `[low, high]`. Defaults to `[24, 96]`. */
  range?: readonly [low: number, high: number]
  /** Output level in dB. Defaults to `-6`. */
  level?: number
  /** Attack time in seconds. Defaults to `0.005`. */
  attack?: number
  /** Base release time in seconds (scaled by `decay`). Defaults to `0.25`. */
  release?: number
  /** Optional lowpass tone filter tuning (centered at `closed` when `tone` is `0.5`). */
  filter?: {
    /** Neutral filter cutoff in Hz. Defaults to `3600`. */
    closed?: number
    /** Resonance Q. Defaults to `0.7`. */
    resonance?: number
  }
  /** Optional stereo chorus tuning scaled by the `space` knob. */
  chorus?: {
    frequency?: number
    delayTime?: number
    depth?: number
    wet?: number
  }
  /** Called once all samples finish loading. */
  onload?: () => void
  /** Called if loading any sample URL fails. */
  onerror?: (error: Error) => void
}

/**
 * A sample-backed instrument with the same four-knob contract (`tone`, `decay`,
 * `color`, `space`) as `createSynth`.
 *
 * ```
 * Tone.Sampler → toneFilter → color ─┬──────────────→ output
 *                                    └→ highs → chorus → wide ─┘
 * ```
 *
 * Safely ignores MIDI events while samples are still loading or in offline unit
 * tests where no audio files have been fetched yet.
 */
export function createSampler(options: SamplerOptions): Instrument {
  const {
    urls,
    baseUrl,
    range = [24, 96],
    level = -6,
    attack = 0.005,
    release = 0.25,
    filter: filterOptions,
    chorus: chorusOptions,
    onload,
    onerror,
  } = options

  const hasUrls = Object.keys(urls).length > 0
  const sampler = new Tone.Sampler({
    urls,
    ...(baseUrl !== undefined ? { baseUrl } : {}),
    attack,
    release,
    ...(onload !== undefined ? { onload } : {}),
    ...(onerror !== undefined ? { onerror } : {}),
  })

  const toneFilter = new Tone.Filter({
    type: 'lowpass',
    rolloff: -24,
    frequency: filterOptions?.closed ?? 3600,
    Q: filterOptions?.resonance ?? 0.7,
  })
  const color = createColor()
  const highs = new Tone.Filter({ type: 'highpass', frequency: WIDE_FROM })
  const chorus = new Tone.Chorus({
    frequency: chorusOptions?.frequency ?? 0.6,
    delayTime: chorusOptions?.delayTime ?? 4.2,
    depth: chorusOptions?.depth ?? 0.65,
    spread: 180,
    wet: 1,
  }).start()
  const spaceReach =
    chorusOptions?.wet !== undefined
      ? Math.min(1.6, chorusOptions.wet * 1.9)
      : SPACE_REACH
  const wide = new Tone.Gain(0)
  const output = new Tone.Volume(level)

  sampler.chain(toneFilter, color.input)
  color.output.connect(output)
  color.output.chain(highs, chorus, wide, output)

  const turns: Record<Knob, (value: number, over: number) => void> = {
    tone(value, over) {
      const cents = (value * 2 - 1) * TONE_REACH
      safeRamp(toneFilter.detune, cents, over, rightNow())
    },
    decay(value) {
      const factor = DECAY_REACH ** (value * 2 - 1)
      sampler.release = Math.max(0.01, Math.min(4, release * factor))
    },
    color: color.turn,
    space(value, over) {
      safeRamp(wide.gain, value * spaceReach, over, rightNow())
    },
  }

  withoutRamps(() => {
    for (const knob of KNOBS) turns[knob](PLAIN_KNOBS[knob], 0)
  })

  let disposed = false

  return {
    play(midi) {
      if (disposed || !hasUrls || !sampler.loaded) return
      const { at, note } = midi
      if (note < range[0] || note > range[1]) return
      const freq = midiToFrequency(clampMidiNote(note))
      if (midi.kind === 'on') {
        const velocity = Math.min(1, Math.max(0, midi.loudness / 127))
        sampler.triggerAttack(freq, at, velocity)
      } else {
        sampler.triggerRelease(freq, at)
      }
    },
    turn(knob, value, over = 0.05) {
      if (disposed) return
      turns[knob](Math.min(1, Math.max(0, value)), over)
    },
    output,
    dispose() {
      disposed = true
      color.dispose()
      for (const node of [sampler, toneFilter, highs, chorus, wide, output]) {
        disposeNode(node)
      }
    },
  }
}
