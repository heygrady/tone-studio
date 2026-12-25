import type { Gain, ToneAudioNode } from 'tone'

/** Seconds spent fading a voice out before it is used again. */
const FADE = 0.004

/** Seconds for the voice to open again, so what is left of the old hit cannot click. */
const RISE = 0.001

/** Smallest gap between two events on one voice. Tone.js throws on a tie. */
const MIN_GAP = 0.003

/**
 * Seconds ahead that a hit is handed to a voice. Until then it waits, so a hit
 * booked for much later never keeps a voice from being used now.
 */
const BOOK_AHEAD = 0.1

export type Note = string | number

/** One copy of a sound: its own volume, and the way to play it. */
export interface PoolVoice {
  gain: Gain
  attack: (note: Note, time: number, velocity?: number) => void
  attackRelease: (
    note: Note,
    duration: number,
    time: number,
    velocity?: number
  ) => void
  release: (note: Note, time: number) => void
}

interface VoiceState {
  voice: PoolVoice
  /** When this voice last started, or will start. */
  startedAt: number
  /** When it was, or will be, released. Infinity while it is held. */
  releasedAt: number
  /** The held note, or null when nothing is held. */
  held: Note | null
}

/**
 * The one rule for sharing voices. Every hit is heard.
 *
 * When all voices are busy, the one that matters least is faded out in a few
 * milliseconds and reused: first a voice that was already released, and among
 * those the one that started longest ago.
 *
 * Hits may overlap, tie or arrive out of order.
 */
export class VoicePool {
  private readonly states: VoiceState[] = []
  private readonly timers = new Set<number>()

  /**
   * @param clock - Any node in the same audio context.
   * @param grow - Makes another voice while the pool may still grow. Without it,
   *   the pool only has the voices given to `add`.
   */
  constructor(
    private readonly clock: ToneAudioNode,
    private readonly grow: () => PoolVoice | undefined = () => undefined
  ) {}

  add(voice: PoolVoice): void {
    this.states.push(createState(voice))
  }

  attack(note: Note, time?: number, velocity?: number): void {
    this.when(time, (at) => {
      this.claim(at, (state, start) => {
        state.releasedAt = Number.POSITIVE_INFINITY
        state.held = note
        state.voice.attack(note, start, velocity)
      })
    })
  }

  attackRelease(
    note: Note,
    duration: Note,
    time?: number,
    velocity?: number
  ): void {
    const seconds = this.clock.toSeconds(duration)
    this.when(time, (at) => {
      this.claim(at, (state, start) => {
        state.releasedAt = start + seconds
        state.held = null
        state.voice.attackRelease(note, seconds, start, velocity)
      })
    })
  }

  /** Release held voices: those playing the given note, or all of them. */
  release(note?: Note, time?: number): void {
    this.when(time, (at) => {
      for (const state of this.states) {
        const { held } = state
        if (held === null) continue
        if (note !== undefined && !this.isSameNote(held, note)) continue
        state.held = null
        state.releasedAt = Math.max(at, state.startedAt + MIN_GAP)
        state.voice.release(held, state.releasedAt)
      }
    })
  }

  /** Forget hits that have not been handed to a voice yet. */
  dispose(): void {
    for (const timer of this.timers) this.clock.context.clearTimeout(timer)
    this.timers.clear()
  }

  /** Run now, or shortly before a time that is still far off. */
  private when(time: number | undefined, action: (at: number) => void): void {
    const { context } = this.clock
    const at = Math.max(time ?? context.now(), context.immediate())
    const wait = at - context.now() - BOOK_AHEAD
    if (!(wait > 0)) {
      action(at)
      return
    }
    const timer = context.setTimeout(() => {
      this.timers.delete(timer)
      try {
        action(Math.max(at, context.immediate()))
      } catch (error) {
        console.warn('A scheduled sound did not play:', error)
      }
    }, wait)
    this.timers.add(timer)
  }

  /** Pick a voice, silence it, and start it at `at` or as soon as it is quiet. */
  private claim(
    at: number,
    play: (state: VoiceState, start: number) => void
  ): void {
    const state = this.pick(at)
    if (state === undefined) return

    let start = at
    if (state.startedAt > Number.NEGATIVE_INFINITY) {
      const { gain } = state.voice.gain
      const fadeFrom = Math.max(
        at - FADE,
        this.clock.immediate(),
        state.startedAt + MIN_GAP
      )
      start = Math.max(at, fadeFrom + FADE)
      gain.cancelScheduledValues(fadeFrom)
      gain.setValueAtTime(1, fadeFrom)
      gain.linearRampToValueAtTime(0, start)
      gain.linearRampToValueAtTime(1, start + RISE)
    }
    state.startedAt = start
    play(state, start)
  }

  private pick(at: number): VoiceState | undefined {
    const unused = this.states.find(
      ({ startedAt }) => startedAt === Number.NEGATIVE_INFINITY
    )
    if (unused !== undefined) return unused

    const extra = this.grow()
    if (extra !== undefined) {
      const state = createState(extra)
      this.states.push(state)
      return state
    }

    const matters = (state: VoiceState) => (state.releasedAt <= at ? 0 : 1)
    return this.states.reduce<VoiceState | undefined>((best, state) => {
      if (best === undefined) return state
      const difference = matters(state) - matters(best)
      if (difference !== 0) return difference < 0 ? state : best
      return state.startedAt < best.startedAt ? state : best
    }, undefined)
  }

  private isSameNote(a: Note, b: Note): boolean {
    return a === b || this.clock.toFrequency(a) === this.clock.toFrequency(b)
  }
}

function createState(voice: PoolVoice): VoiceState {
  return {
    voice,
    startedAt: Number.NEGATIVE_INFINITY,
    releasedAt: Number.NEGATIVE_INFINITY,
    held: null,
  }
}
