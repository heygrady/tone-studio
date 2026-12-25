/**
 * VoicePool - Pure domain entity for managing polyphonic voices.
 *
 * Handles the logic of voice allocation and stealing without being
 * tied to any specific audio library or UI framework.
 *
 * This follows Tactical DDD by extracting core logic into a focused module.
 */

export type VoiceStatus = 'free' | 'active'

/**
 * Domain representation of a single voice.
 * Generic T allows attaching an implementation-specific node (e.g., Tone.Synth).
 */
export interface Voice<T> {
  id: string
  node: T
  status: VoiceStatus
  note?: number | undefined
  velocity?: number | undefined
  startTime?: number | undefined
  expectedEndTime?: number | undefined
}

/**
 * VoicePool manages a collection of voices and provides methods for
 * allocation, stealing, and release.
 */
export class VoicePool<T> {
  private noteToVoiceMap = new Map<number, Voice<T>>()

  constructor(private voices: Voice<T>[]) {
    // Ensure map is synced with initial state
    for (const voice of voices) {
      if (voice.status === 'active' && voice.note !== undefined) {
        this.noteToVoiceMap.set(voice.note, voice)
      }
    }
  }

  /**
   * Returns all voices in the pool.
   */
  get allVoices(): Voice<T>[] {
    return this.voices
  }

  /**
   * Find an active voice by its note number.
   */
  getVoiceByNote(note: number): Voice<T> | undefined {
    return this.noteToVoiceMap.get(note)
  }

  /**
   * Allocate a voice for a new note.
   *
   * @returns The allocated voice and whether it was stolen from another note.
   */
  allocate(
    note: number,
    velocity: number,
    startTime: number,
    stealMode: 'soonest' | 'oldest' | 'quietest' | 'none'
  ):
    | { voice: Voice<T>; stolen: boolean; previousNote?: number | undefined }
    | undefined {
    // 1. Check if note is already playing
    const existingVoice = this.noteToVoiceMap.get(note)
    if (existingVoice) {
      existingVoice.velocity = velocity
      existingVoice.startTime = startTime
      existingVoice.status = 'active'
      return { voice: existingVoice, stolen: false }
    }

    // 2. Try to find a free voice
    let voice = this.findFreeVoice(startTime)
    let stolen = false
    let previousNote: number | undefined

    if (!voice) {
      // 3. Pool is full, try to steal
      voice = this.steal(stealMode)
      if (voice) {
        stolen = true
        previousNote = voice.note
        // If we are stealing, we must remove the previous note mapping
        if (voice.note !== undefined) {
          this.noteToVoiceMap.delete(voice.note)
        }
      }
    }

    if (voice) {
      voice.status = 'active'
      voice.note = note
      voice.velocity = velocity
      voice.startTime = startTime
      voice.expectedEndTime = undefined
      this.noteToVoiceMap.set(note, voice)
      return { voice, stolen, previousNote }
    }

    return undefined
  }

  /**
   * Release a specific note.
   *
   * @returns The voice that was playing the note, now in 'free' state.
   */
  releaseNote(note: number): Voice<T> | undefined {
    const voice = this.noteToVoiceMap.get(note)
    if (voice) {
      voice.status = 'free'
      this.noteToVoiceMap.delete(note)
      return voice
    }
    return undefined
  }

  /**
   * Mark all active voices as free.
   *
   * @returns The voices that were active and are now free.
   */
  releaseAll(): Voice<T>[] {
    const activeVoices = this.voices.filter((v) => v.status === 'active')
    for (const voice of activeVoices) {
      voice.status = 'free'
    }
    this.noteToVoiceMap.clear()
    return activeVoices
  }

  /**
   * Mark a voice as free (idle).
   */
  freeVoice(voice: Voice<T>): void {
    voice.status = 'free'
    if (voice.note !== undefined) {
      this.noteToVoiceMap.delete(voice.note)
    }
    voice.note = undefined
    voice.velocity = undefined
    voice.startTime = undefined
    voice.expectedEndTime = undefined
  }

  /**
   * Internal: Find a free voice.
   * Also treats active voices with expired expectedEndTime as free (self-healing).
   */
  private findFreeVoice(startTime?: number): Voice<T> | undefined {
    // First try truly free voices
    const free = this.voices.find((v) => v.status === 'free')
    if (free) return free

    // Self-healing: treat active voices with expired expectedEndTime as free
    if (startTime !== undefined) {
      const expired = this.voices.find(
        (v) =>
          v.status === 'active' &&
          v.expectedEndTime !== undefined &&
          v.expectedEndTime <= startTime
      )
      if (expired) {
        // Clean up the expired voice
        if (expired.note !== undefined) {
          this.noteToVoiceMap.delete(expired.note)
        }
        expired.status = 'free'
        expired.note = undefined
        expired.velocity = undefined
        expired.startTime = undefined
        expired.expectedEndTime = undefined
        return expired
      }
    }

    return undefined
  }

  /**
   * Internal: Steal a voice based on the mode.
   */
  private steal(
    mode: 'soonest' | 'oldest' | 'quietest' | 'none'
  ): Voice<T> | undefined {
    switch (mode) {
      case 'soonest':
        return this.findSoonestVoice()
      case 'oldest':
        return this.findOldestVoice()
      case 'quietest':
        return this.findQuietestVoice()
      default:
        return undefined
    }
  }

  private findSoonestVoice(): Voice<T> | undefined {
    const activeVoices = this.voices.filter((v) => v.status === 'active')
    if (activeVoices.length === 0) return undefined

    return activeVoices.reduce((soonest, v) => {
      // Voices with known expectedEndTime are preferred steal targets.
      // Infinity (attack-only) sorts last, so oldest fallback kicks in naturally.
      const vEnd = v.expectedEndTime ?? Number.POSITIVE_INFINITY
      const sEnd = soonest.expectedEndTime ?? Number.POSITIVE_INFINITY
      if (vEnd !== sEnd) return vEnd < sEnd ? v : soonest
      // Tie-break: oldest start time
      return (v.startTime ?? 0) < (soonest.startTime ?? 0) ? v : soonest
    })
  }

  private findOldestVoice(): Voice<T> | undefined {
    const activeVoices = this.voices.filter((v) => v.status === 'active')
    if (activeVoices.length === 0) return undefined

    return activeVoices.reduce((oldest, v) => {
      // Default to 0 for unknown startTime to treat them as oldest
      const vTime = v.startTime ?? 0
      const oTime = oldest.startTime ?? 0
      return vTime < oTime ? v : oldest
    })
  }

  private findQuietestVoice(): Voice<T> | undefined {
    const activeVoices = this.voices.filter((v) => v.status === 'active')
    if (activeVoices.length === 0) return undefined

    return activeVoices.reduce((quietest, v) => {
      // Default to 1.0 (full volume) for unknown velocity to avoid stealing them first
      const vVel = v.velocity ?? 1.0
      const qVel = quietest.velocity ?? 1.0
      return vVel < qVel ? v : quietest
    })
  }
}
