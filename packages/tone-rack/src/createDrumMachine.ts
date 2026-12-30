import { velocityToGain } from '@heygrady/tone-core'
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
const PUSH = { attack: 0.008, decay: 0.18 }
/** Deterministic round-robin pitch/timbre nuance for percussion hits (±3%). */
const RR_RATE = [1, 1.03, 0.97, 1.015] as const
/** Deterministic round-robin gain nuance for percussion hits (±4%). */
const RR_GAIN = [1, 0.96, 1.035, 0.975] as const
/** Voices that receive deterministic anti-machine-gun round-robin variation. */
const RR_VOICES = new Set([
  'hat',
  'open',
  'snare',
  'clap',
  'shaker',
  'tamb',
  'rim',
  'tomhi',
  'tommid',
  'tomlo',
])
/** Loudness threshold below which snare plays its darker, tighter ghost buffer. */
const SNARE_SOFT_THRESHOLD = 72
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
 * rings for as long as it does. A closed hat cuts all open ones off.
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
          softSample: undefined as Tone.ToneAudioBuffer | undefined,
          longer: 1,
          hitCount: 0,
        },
      ]
    })
  )
  const activeOpenHats = new Set<Tone.ToneBufferSource>()
  const activeHits = new Map<Tone.ToneBufferSource, number>()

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
        pad.softSample?.dispose()
        const drum = profile.drums[voice]
        pad.sample = Tone.ToneAudioBuffer.fromArray(
          makeDrum(drum, sampleRate, longer)
        )
        if (voice === 'snare') {
          // Soft ghost snare buffer: shorter decay and darker upper band.
          const softDrum = {
            ...drum,
            layers: drum.layers.map((layer) => ({
              ...layer,
              decay: layer.decay * 0.65,
              ...(layer.gate !== undefined && { gate: layer.gate * 0.55 }),
              ...(layer.source === 'noise' && {
                below: Math.min(layer.below ?? 3200, 3200),
              }),
            })),
          }
          pad.softSample = Tone.ToneAudioBuffer.fromArray(
            makeDrum(softDrum, sampleRate, longer)
          )
        } else {
          pad.softSample = undefined
        }
        pad.longer = longer
      }
      const useRr = RR_VOICES.has(voice)
      const rrSlot = useRr ? pad.hitCount++ % RR_RATE.length : 0
      const velNorm = velocityToGain(loudness, 'melodic')
      const velTilt = useRr ? 0.96 + 0.04 * velNorm : 1
      const playbackRate = (useRr ? (RR_RATE[rrSlot] ?? 1) : 1) * velTilt
      const rrGain = useRr ? (RR_GAIN[rrSlot] ?? 1) : 1
      const buffer =
        voice === 'snare' &&
        loudness < SNARE_SOFT_THRESHOLD &&
        pad.softSample !== undefined
          ? pad.softSample
          : pad.sample
      // Prune hits that have already finished by `at` before enforcing voice cap
      // so long cymbal/tom tails aren't prematurely stolen by dense 16th hats.
      for (const [source, endAt] of activeHits) {
        if (endAt <= at) {
          activeHits.delete(source)
          activeOpenHats.delete(source)
        }
      }
      while (activeHits.size >= MAX_ACTIVE_HITS) {
        const oldest = activeHits.keys().next().value
        if (oldest === undefined) break
        activeHits.delete(oldest)
        activeOpenHats.delete(oldest)
        oldest.onended = () => {}
        try {
          oldest.stop(at)
        } catch {
          // Ignore if already stopped.
        }
        disposeNode(oldest)
      }
      const hit = new Tone.ToneBufferSource({
        url: buffer,
        fadeOut: CHOKE,
        playbackRate,
      }).connect(place ?? color.input)
      trackNodeCreated()
      const durationSec =
        buffer.duration > 0 && playbackRate > 0
          ? buffer.duration / playbackRate
          : 0.5
      activeHits.set(hit, at + durationSec)
      hit.onended = () => {
        activeHits.delete(hit)
        activeOpenHats.delete(hit)
        disposeNode(hit)
      }
      // Compensate Tone.Panner's -3.01 dB (1/sqrt(2)) mono-to-stereo equal-power
      // center attenuation so panned voices (hats, cymbals, toms) match center
      // voices (kick, snare, clap) and offline drumsOffline.ts parity.
      const panComp = place ? Math.SQRT2 : 1
      hit.start(
        at,
        0,
        undefined,
        velocityToGain(loudness, 'percussive') * rrGain * panComp
      )

      if (voice === 'hat') {
        for (const open of activeOpenHats) {
          try {
            open.stop(at)
          } catch {
            // Ignore if already stopped.
          }
        }
        activeOpenHats.clear()
      } else if (voice === 'open') {
        activeOpenHats.add(hit)
      }
      if (voice === 'kick') trigger.triggerAttack(at)
    },
    turn(knob, value, over = 0.05) {
      turns[knob](Math.min(1, Math.max(0, value)), over)
    },
    output,
    trigger,
    dispose() {
      for (const hit of activeHits.keys()) {
        hit.onended = () => {}
        disposeNode(hit)
      }
      activeHits.clear()
      activeOpenHats.clear()
      color.dispose()
      for (const pad of pads.values()) {
        pad.sample?.dispose()
        pad.sample = undefined
        pad.softSample?.dispose()
        pad.softSample = undefined
        if (pad.place) disposeNode(pad.place)
      }
      for (const node of [highs, trigger, output]) disposeNode(node)
    },
  }
}
