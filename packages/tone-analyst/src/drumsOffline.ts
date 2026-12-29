import {
  type ClipNote,
  DRUM_NOTES,
  DRUM_VOICES,
  type DrumVoice,
} from '@heygrady/tone-midi'
import type { Drum, DrumLayer, DrumProfile } from '@heygrady/tone-rack/profiles'

const METAL = [1, 1.483, 1.932, 2.546, 2.63, 3.897] as const
const HEARD = 6.9
const LONGEST = 4
const CLOSING = 0.02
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

/** Simple deterministic PRNG matching the noise character of `makeDrum`. */
function makeRng(seedText: string): () => number {
  let state = 2166136261
  for (let i = 0; i < seedText.length; i++) {
    state ^= seedText.charCodeAt(i)
    state = Math.imul(state, 16777619)
  }
  return () => {
    state = (state + 0x6d2b79f5) | 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

type SvfFilter = (sample: number) => number

function makeSvfFilter(
  type: 'above' | 'below',
  hz: number,
  rate: number
): SvfFilter {
  const clampedHz = Math.max(10, Math.min(rate * 0.45, hz))
  const g = Math.tan((Math.PI * clampedHz) / rate)
  const a1 = 1 / (1 + g * (g + Math.SQRT2))
  let low = 0
  let band = 0
  return (sample) => {
    const v3 = sample - low
    const v1 = a1 * (band + g * v3)
    const v2 = low + g * v1
    band = 2 * v1 - band
    low = 2 * v2 - low
    return type === 'below' ? v2 : sample - Math.SQRT2 * v1 - v2
  }
}

function makeSource(
  source: DrumLayer['source'],
  rate: number,
  nextRand: () => number
): (time: number) => number {
  if (source === 'noise') return () => nextRand() * 2 - 1
  if ('metal' in source) {
    const waves = METAL.map((ratio) => ({
      step: (ratio * source.metal) / rate,
      phase: nextRand(),
    }))
    return () => {
      let sum = 0
      for (const wave of waves) {
        wave.phase = (wave.phase + wave.step) % 1
        sum += wave.phase < 0.5 ? 1 : -1
      }
      return sum / waves.length
    }
  }
  const [from, to] = source.sine
  let phase = 0
  return (time) => {
    phase += (to + (from - to) * Math.exp(-time / source.fall)) / rate
    return Math.sin(2 * Math.PI * phase)
  }
}

const lengthOf = ({ decay, wait = 0, gate = Infinity }: DrumLayer) =>
  wait + Math.min(decay * HEARD, gate + CLOSING * HEARD)

/** Pure-JS drum voice PCM synthesizer mirroring `@heygrady/tone-rack` `makeDrum`. */
export function synthesizeDrumVoice(
  drum: Drum,
  rate: number,
  longer = 1
): Float32Array {
  const layers = drum.layers.map((layer) => ({
    ...layer,
    decay: layer.decay * longer,
    ...(layer.gate !== undefined && { gate: layer.gate * longer }),
  }))
  const seconds = Math.min(LONGEST, Math.max(...layers.map(lengthOf)))
  const samples = new Float32Array(Math.ceil(seconds * rate))
  const nextRand = makeRng('drums')

  for (const layer of layers) {
    const { level, decay, wait = 0, gate = Infinity, above, below } = layer
    const sound = makeSource(layer.source, rate, nextRand)
    const filters: SvfFilter[] = []
    if (above !== undefined) filters.push(makeSvfFilter('above', above, rate))
    if (below !== undefined) filters.push(makeSvfFilter('below', below, rate))
    const end = Math.min(samples.length, Math.ceil(lengthOf(layer) * rate))
    for (let i = Math.round(wait * rate); i < end; i++) {
      const time = i / rate - wait
      let sample = sound(time)
      for (const filter of filters) sample = filter(sample)
      let strength = level * Math.exp(-time / decay)
      if (time > gate) strength *= Math.exp((gate - time) / CLOSING)
      samples[i] = (samples[i] ?? 0) + sample * strength
    }
  }

  const { drive = 0 } = drum
  let peak = 0
  for (let i = 0; i < samples.length; i++) {
    const raw = samples[i] ?? 0
    const pushed = drive > 0 ? Math.tanh(raw * drive) : raw
    samples[i] = pushed
    peak = Math.max(peak, Math.abs(pushed))
  }
  const gain = 10 ** (drum.level / 20) / (peak || 1)
  const fade = CLOSING * rate
  for (let i = 0; i < samples.length; i++) {
    samples[i] =
      (samples[i] ?? 0) * gain * Math.min(1, (samples.length - i) / fade)
  }
  return samples
}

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
    const velNorm = Math.min(1, Math.max(0, hit.loudness / 127))
    const velTilt = useRr ? 0.96 + 0.04 * velNorm : 1
    const playbackRate = (useRr ? (RR_RATE[rrSlot] ?? 1) : 1) * velTilt
    const rrGain = useRr ? (RR_GAIN[rrSlot] ?? 1) : 1
    const hitGain = (hit.loudness / 127) ** 1.6 * rrGain * kitGain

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
