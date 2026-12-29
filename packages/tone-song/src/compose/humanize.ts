import { Rng } from '@heygrady/tone-math'
import { type Clip, DRUM_NOTES } from '@heygrady/tone-midi'
import type { Seed } from '../types.js'

/** Optional groove humanization applied to composed clips. */
export interface HumanizeOptions {
  /** Micro-timing jitter amplitude in 16th-note steps (e.g. `0.03`). Kick & bass stay locked to the grid. */
  timing?: number
  /** Velocity nuance amplitude in MIDI velocity units (e.g. `6`). */
  velocity?: number
  /** 16th-note swing push on odd 16th steps (`0` = straight, `0.1..0.25` = gentle groove). */
  swing?: number
}

const KICK_NOTE: number = DRUM_NOTES.kick

function clampVelocity(value: number): number {
  return Math.min(127, Math.max(1, Math.round(value)))
}

function roundStep(value: number, maxStep = Infinity): number {
  const clamped = Math.min(maxStep, Math.max(0, value))
  return Math.round(clamped * 1000) / 1000
}

/**
 * Apply deterministic micro-timing, velocity nuance, and optional 16th-note swing
 * to composed clips while keeping kick and bass locked dead-tight to the grid.
 */
export function humanizeClips(
  clips: readonly Clip[],
  humanize: HumanizeOptions | undefined,
  seed: Seed,
  fromBar = 0
): Clip[] {
  if (!humanize) return [...clips]
  const timing = Math.max(0, humanize.timing ?? 0)
  const velocity = Math.max(0, humanize.velocity ?? 0)
  const swing = Math.max(0, Math.min(0.45, humanize.swing ?? 0))
  if (timing === 0 && velocity === 0 && swing === 0) return [...clips]

  return clips.map((clip) => {
    const isLockedPart = clip.part === 'bass' || clip.part === 'effects'
    const isMelodicNonDrum =
      clip.part === 'arp' || clip.part === 'lead' || clip.part === 'bass'
    const isMonophonicPart = clip.part === 'arp' || clip.part === 'bass'
    const maxStep = Math.max(0, clip.bars * 16 - 0.05)

    const shifted = clip.notes.map((note) => {
      const isKick = clip.part === 'drums' && note.note === KICK_NOTE
      const lockJitter = isLockedPart || isKick
      const absStep = fromBar * 16 + note.step
      const rng = new Rng(
        `humanize/${String(seed)}/${clip.part}/${absStep}/${note.note}`
      )
      const jitter = lockJitter ? 0 : (rng.next() * 2 - 1) * timing
      const isOffSixteenth = Math.round(absStep) % 2 === 1
      const swingShift = clip.part !== 'effects' && isOffSixteenth ? swing : 0
      const velShift =
        clip.part === 'effects' ? 0 : (rng.next() * 2 - 1) * velocity
      return {
        origStep: note.step,
        origLength: note.length,
        note: {
          ...note,
          step: roundStep(note.step + jitter + swingShift, maxStep),
          loudness: clampVelocity(note.loudness + velShift),
        },
      }
    })

    shifted.sort(
      (a, b) => a.note.step - b.note.step || a.note.note - b.note.note
    )

    if (isMelodicNonDrum) {
      for (let i = 0; i < shifted.length - 1; i++) {
        const cur = shifted[i]
        const next = shifted[i + 1]
        if (!cur || !next) continue
        const samePitch = cur.note.note === next.note.note
        const wasNonOverlapping =
          cur.origStep + cur.origLength <= next.origStep + 1e-6
        const shouldGuard =
          !cur.note.legato &&
          (samePitch || (isMonophonicPart && wasNonOverlapping))
        if (!shouldGuard) continue
        if (cur.note.step + cur.note.length > next.note.step - 0.01) {
          cur.note.length = Math.max(
            0.05,
            roundStep(next.note.step - cur.note.step - 0.01)
          )
        }
      }
    }

    return { ...clip, notes: shifted.map((entry) => entry.note) }
  })
}
