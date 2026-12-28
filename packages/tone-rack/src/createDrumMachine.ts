import {
  disposeNode,
  safeRamp,
  trackNodeCreated,
  withoutRamps,
} from '@heygrady/tone-core/nodes'
import { DRUM_NOTES, DRUM_VOICES } from '@heygrady/tone-midi'
import * as Tone from 'tone'
import { createColor } from './createColor.js'
import { makeDrum } from './drums/makeDrum.js'
import type { Instrument } from './Instrument.js'
import { KNOBS, type Knob, PLAIN_KNOBS } from './knobs.js'
import type { DrumProfile } from './profiles/types.js'
import { rightNow } from './rightNow.js'

/** `tone` turns the highs this far up and down, in dB. */
const TONE_REACH = 12
/** What is higher than this gets brighter with `tone`, in Hz. */
const TONE_FROM = 2500
/** `decay` makes drums this much shorter or longer. */
const DECAY_REACH = 2.5
/** Seconds that a drum takes to stop when another one cuts it off. */
const CHOKE = 0.01
/** Seconds that the kick holds other sounds down. */
const PUSH = { attack: 0.012, decay: 0.45 }
/** Deterministic round-robin pitch/timbre nuance for hi-hat hits (±4%). */
const HAT_RR_RATE = [1, 1.04, 0.96, 1.02] as const
/** Deterministic round-robin gain nuance for hi-hat hits (±5%). */
const HAT_RR_GAIN = [1, 0.95, 1.04, 0.97] as const
/** Hard upper bound on concurrent one-shot drum hit sources (strict O(1) memory). */
const MAX_ACTIVE_HITS = 16

export interface DrumInstrument extends Instrument {
  /**
   * Goes from 0 to 1 and back with every kick, as fast as a sound can. Nobody
   * hears it. It is for the ducker, which pushes other sounds down
   */
  trigger: Tone.ToneAudioNode
}

/**
 * A drum machine: plays a sample for each note. A note has no end, because a drum
 * rings for as long as it does. A closed hat cuts an open one off.
 */
export function createDrumMachine(profile: DrumProfile): DrumInstrument {
  const color = createColor()
  const highs = new Tone.Filter({ type: 'highshelf', frequency: TONE_FROM })
  const output = new Tone.Volume(profile.level)
  color.output.chain(highs, output)
  const trigger = new Tone.Envelope({ ...PUSH, sustain: 0, release: 0.1 })

  const { sampleRate } = Tone.getContext()
  let longer = 1
  const pads = new Map(
    DRUM_VOICES.map((voice) => {
      const { pan = 0 } = profile.drums[voice]
      const place = pan === 0 ? undefined : new Tone.Panner({ channelCount: 1 })
      place?.connect(color.input)
      return [
        DRUM_NOTES[voice] as number,
        {
          voice,
          pan,
          place,
          sample: undefined as Tone.ToneAudioBuffer | undefined,
          longer: 1,
        },
      ]
    })
  )
  let openHat: Tone.ToneBufferSource | undefined
  let hatHitCount = 0
  const activeHits = new Set<Tone.ToneBufferSource>()

  const turns: Record<Knob, (value: number, over: number) => void> = {
    tone(value, over) {
      const gain = (value * 2 - 1) * TONE_REACH
      safeRamp(highs.gain, gain, over, rightNow())
    },
    decay(value) {
      // Quantize to discrete 5% buckets so tiny float nudges (DNA/glides)
      // never thrash PCM drum sample buffer regeneration.
      longer = Math.round(DECAY_REACH ** (value * 2 - 1) * 20) / 20
    },
    color: color.turn,
    space(value, over) {
      for (const { place, pan } of pads.values()) {
        if (place) safeRamp(place.pan, pan * value, over, rightNow())
      }
    },
  }
  withoutRamps(() => {
    for (const knob of KNOBS) turns[knob](PLAIN_KNOBS[knob], 0)
  })

  return {
    play(midi) {
      const pad = pads.get(midi.note)
      if (pad === undefined || midi.kind === 'off') return
      const { at, loudness } = midi
      const { voice, place } = pad
      if (pad.sample === undefined || pad.longer !== longer) {
        pad.sample?.dispose()
        pad.sample = Tone.ToneAudioBuffer.fromArray(
          makeDrum(profile.drums[voice], sampleRate, longer)
        )
        pad.longer = longer
      }
      const isHat = voice === 'hat' || voice === 'open'
      const rrSlot = isHat ? hatHitCount++ % HAT_RR_RATE.length : 0
      const playbackRate = isHat ? (HAT_RR_RATE[rrSlot] ?? 1) : 1
      const rrGain = isHat ? (HAT_RR_GAIN[rrSlot] ?? 1) : 1
      while (activeHits.size >= MAX_ACTIVE_HITS) {
        const oldest = activeHits.values().next().value
        if (oldest === undefined) break
        activeHits.delete(oldest)
        if (openHat === oldest) openHat = undefined
        oldest.onended = () => {}
        try {
          oldest.stop(at)
        } catch {
          // Ignore if already stopped.
        }
        disposeNode(oldest)
      }
      const hit = new Tone.ToneBufferSource({
        url: pad.sample,
        fadeOut: CHOKE,
        playbackRate,
      }).connect(place ?? color.input)
      trackNodeCreated()
      activeHits.add(hit)
      hit.onended = () => {
        activeHits.delete(hit)
        if (openHat === hit) openHat = undefined
        disposeNode(hit)
      }
      hit.start(at, 0, undefined, (loudness / 110) ** 1.6 * rrGain)

      if (voice === 'hat') openHat?.stop(at)
      if (voice === 'hat' || voice === 'open') {
        openHat = voice === 'open' ? hit : undefined
      }
      if (voice === 'kick') trigger.triggerAttack(at)
    },
    turn(knob, value, over = 0.05) {
      turns[knob](Math.min(1, Math.max(0, value)), over)
    },
    output,
    trigger,
    dispose() {
      for (const hit of activeHits) {
        hit.onended = () => {}
        disposeNode(hit)
      }
      activeHits.clear()
      openHat = undefined
      color.dispose()
      for (const pad of pads.values()) {
        pad.sample?.dispose()
        pad.sample = undefined
        if (pad.place) disposeNode(pad.place)
      }
      for (const node of [highs, trigger, output]) disposeNode(node)
    },
  }
}
