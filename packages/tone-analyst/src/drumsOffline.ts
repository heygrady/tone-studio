import { velocityToGain } from '@heygrady/tone-core'
import {
  type ClipNote,
  DRUM_NOTES,
  DRUM_VOICES,
  type DrumVoice,
} from '@heygrady/tone-midi'
import { makeDrum } from '@heygrady/tone-rack/drums'
import type { Drum, DrumProfile } from '@heygrady/tone-rack/profiles'

const CHOKE_SECONDS = 0.01
const DECAY_REACH = 2.5
const SNARE_SOFT_THRESHOLD = 72
const RR_RATE = [1, 1.03, 0.97, 1.015] as const
const RR_GAIN = [1, 0.96, 1.035, 0.975] as const
const RR_VOICES = new Set<DrumVoice>([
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

const NOTE_TO_VOICE = new Map<number, DrumVoice>(
  DRUM_VOICES.map((voice) => [DRUM_NOTES[voice] as number, voice])
)

/**
 * Pure-JS drum voice PCM synthesizer — single source of truth from
 * `@heygrady/tone-rack/profiles` so offline calibration and live playback
 * never diverge.
 */
export const synthesizeDrumVoice = makeDrum

export interface RenderDrumStemOptions {
  readonly profile: DrumProfile
  readonly notes: readonly ClipNote[]
  readonly secondsPerStep: number
  readonly totalSteps: number
  readonly totalFrames: number
  readonly sampleRate: number
  readonly decayKnob: number
  readonly spaceKnob: number
  readonly channelLevelDb: number
}

/**
 * Render a full stereo drum stem offline with ghost-snare layer, round-robin
 * pitch/gain nuance, open-hat choke, and per-voice stereo panning.
 */
export function renderDrumStem(options: RenderDrumStemOptions): {
  readonly left: Float32Array
  readonly right: Float32Array
  readonly noteCount: number
} {
  const {
    profile,
    notes,
    secondsPerStep,
    totalSteps,
    totalFrames,
    sampleRate,
    decayKnob,
    spaceKnob,
    channelLevelDb,
  } = options

  const longer = Math.round(DECAY_REACH ** (decayKnob * 2 - 1) * 20) / 20
  const kitGain = 10 ** ((profile.level + channelLevelDb) / 20)
  const voiceBuffers = new Map<DrumVoice, Float32Array>()
  let softSnareBuffer: Float32Array | undefined

  const getVoiceBuffer = (voice: DrumVoice, loudness: number): Float32Array => {
    if (voice === 'snare' && loudness < SNARE_SOFT_THRESHOLD) {
      if (softSnareBuffer === undefined) {
        const drum = profile.drums.snare
        const softDrum: Drum = {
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
        softSnareBuffer = synthesizeDrumVoice(softDrum, sampleRate, longer)
      }
      return softSnareBuffer
    }
    const existing = voiceBuffers.get(voice)
    if (existing !== undefined) return existing
    const created = synthesizeDrumVoice(
      profile.drums[voice],
      sampleRate,
      longer
    )
    voiceBuffers.set(voice, created)
    return created
  }

  interface DrumHit {
    readonly voice: DrumVoice
    readonly frame: number
    readonly loudness: number
  }
  const hits: DrumHit[] = []
  for (const note of notes) {
    if (note.step < 0 || note.step >= totalSteps) continue
    const voice = NOTE_TO_VOICE.get(note.note)
    if (voice === undefined) continue
    const frame = Math.floor(note.step * secondsPerStep * sampleRate)
    if (frame < 0 || frame >= totalFrames) continue
    hits.push({ voice, frame, loudness: note.loudness })
  }
  hits.sort((a, b) => a.frame - b.frame)

  const hatFrames = hits
    .filter((hit) => hit.voice === 'hat')
    .map((hit) => hit.frame)
  const hitCounts = new Map<DrumVoice, number>()
  const left = new Float32Array(totalFrames)
  const right = new Float32Array(totalFrames)
  const chokeFrames = Math.max(1, Math.round(CHOKE_SECONDS * sampleRate))

  for (const hit of hits) {
    const buffer = getVoiceBuffer(hit.voice, hit.loudness)
    const useRr = RR_VOICES.has(hit.voice)
    const count = hitCounts.get(hit.voice) ?? 0
    hitCounts.set(hit.voice, count + 1)
    const rrSlot = useRr ? count % RR_RATE.length : 0
    const velNorm = velocityToGain(hit.loudness, 'melodic')
    const velTilt = useRr ? 0.96 + 0.04 * velNorm : 1
    const playbackRate = (useRr ? (RR_RATE[rrSlot] ?? 1) : 1) * velTilt
    const rrGain = useRr ? (RR_GAIN[rrSlot] ?? 1) : 1
    const hitGain =
      velocityToGain(hit.loudness, 'percussive') * rrGain * kitGain

    const pan = Math.max(
      -1,
      Math.min(1, (profile.drums[hit.voice].pan ?? 0) * spaceKnob)
    )
    const panAngle = ((pan + 1) * Math.PI) / 4
    const panL = Math.cos(panAngle) * hitGain
    const panR = Math.sin(panAngle) * hitGain

    // Closed hat chokes any ringing open hat over 10 ms.
    let chokeAt = totalFrames
    if (hit.voice === 'open') {
      const nextHat = hatFrames.find((f) => f > hit.frame)
      if (nextHat !== undefined) chokeAt = nextHat
    }

    const renderedLen = Math.floor(buffer.length / playbackRate)
    const endFrame = Math.min(
      totalFrames,
      hit.frame + renderedLen,
      chokeAt + chokeFrames
    )
    for (let f = hit.frame; f < endFrame; f++) {
      const pos = (f - hit.frame) * playbackRate
      const idx = Math.floor(pos)
      const frac = pos - idx
      const s0 = buffer[idx] ?? 0
      const s1 = buffer[idx + 1] ?? s0
      let sample = s0 + (s1 - s0) * frac
      if (f >= chokeAt) {
        sample *= Math.max(0, 1 - (f - chokeAt) / chokeFrames)
      }
      left[f] = (left[f] ?? 0) + sample * panL
      right[f] = (right[f] ?? 0) + sample * panR
    }
  }

  return { left, right, noteCount: hits.length }
}
