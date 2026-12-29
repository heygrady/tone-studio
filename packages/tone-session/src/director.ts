import type { Moods } from '@heygrady/tone-song'

/**
 * Semantic game-state music cues for the Music Director.
 *
 * Instead of manually tuning five raw mood floats in every game state, pass a
 * semantic `cue` to `<Soundtrack>` (optionally refined by `moods` overrides).
 */
export const MUSIC_CUES = [
  'calm',
  'cruise',
  'build',
  'peak',
  'breather',
  'tension',
] as const

export type MusicCue = (typeof MUSIC_CUES)[number]

const CUE_TABLE: Readonly<Record<MusicCue, Readonly<Partial<Moods>>>> = {
  calm: {
    energy: 0.22,
    brightness: 0.38,
    space: 0.78,
    density: 0.28,
    tension: 0.15,
  },
  cruise: {
    energy: 0.52,
    brightness: 0.55,
    space: 0.56,
    density: 0.55,
    tension: 0.25,
  },
  build: {
    energy: 0.72,
    brightness: 0.68,
    space: 0.48,
    density: 0.72,
    tension: 0.58,
  },
  peak: {
    energy: 0.94,
    brightness: 0.82,
    space: 0.36,
    density: 0.9,
    tension: 0.72,
  },
  breather: {
    energy: 0.32,
    brightness: 0.44,
    space: 0.82,
    density: 0.32,
    tension: 0.12,
  },
  tension: {
    energy: 0.66,
    brightness: 0.36,
    space: 0.62,
    density: 0.64,
    tension: 0.88,
  },
}

/** Resolve a semantic `MusicCue` into a calibrated `Partial<Moods>` snapshot. */
export function cueMoods(cue: MusicCue): Partial<Moods> {
  return { ...CUE_TABLE[cue] }
}

/** Options for `createMusicDirector`. */
export interface MusicDirectorOptions {
  /** Starting cue. Default `'cruise'`. */
  readonly initialCue?: MusicCue | undefined
  /** Minimum dwell time before switching cues, in ms. Default `1500`. */
  readonly dwellMs?: number | undefined
  /** Hysteresis margin (`0..0.25`) around intensity thresholds. Default `0.08`. */
  readonly hysteresis?: number | undefined
  /** Optional clock source in ms (for deterministic testing). Default `Date.now`. */
  readonly now?: (() => number) | undefined
}

/** Stateful game music director with hysteresis and minimum dwell protection. */
export interface MusicDirector {
  /** Currently active semantic cue. */
  readonly cue: () => MusicCue
  /** Calibrated mood targets for the currently active cue. */
  readonly moods: () => Partial<Moods>
  /**
   * Request a specific cue. Ignored while within `dwellMs` of the last switch
   * unless `force: true` is passed. Returns the resulting active cue.
   */
  readonly request: (
    next: MusicCue,
    options?: { readonly force?: boolean | undefined }
  ) => MusicCue
  /**
   * Update the director from continuous gameplay `intensity` (`0..1`) and
   * optional `tension` (`0..1`) with hysteresis + dwell protection.
   */
  readonly update: (intensity: number, tension?: number) => MusicCue
}

const clamp01 = (value: number): number => Math.min(1, Math.max(0, value))

/**
 * Create a stateful Music Director with hysteresis bands and minimum dwell time
 * so rapid gameplay intensity jitter never thrashes between cues.
 */
export function createMusicDirector(
  options: MusicDirectorOptions = {}
): MusicDirector {
  let activeCue: MusicCue = options.initialCue ?? 'cruise'
  const dwellMs = Math.max(0, options.dwellMs ?? 1500)
  const hyst = Math.min(0.25, Math.max(0, options.hysteresis ?? 0.08))
  const now = options.now ?? (() => Date.now())
  let lastSwitchAt = now() - dwellMs

  const commit = (next: MusicCue, force = false): MusicCue => {
    if (next === activeCue) return activeCue
    const t = now()
    if (!force && t - lastSwitchAt < dwellMs) return activeCue
    activeCue = next
    lastSwitchAt = t
    return activeCue
  }

  const pickWithHysteresis = (intensity: number, tension: number): MusicCue => {
    const i = clamp01(intensity)
    const ten = clamp01(tension)
    const half = hyst / 2

    if (activeCue === 'tension') {
      if (ten >= 0.72 - half && i < 0.85) return 'tension'
    } else if (ten >= 0.72 + half && i < 0.85) {
      return 'tension'
    }

    const calmMax = activeCue === 'calm' ? 0.28 + half : 0.28 - half
    const cruiseMax =
      activeCue === 'cruise'
        ? 0.58 + half
        : activeCue === 'build'
          ? 0.58 - half
          : 0.58
    const buildMax =
      activeCue === 'build'
        ? 0.8 + half
        : activeCue === 'peak'
          ? 0.8 - half
          : 0.8

    if (i < calmMax) return 'calm'
    if (i < cruiseMax) return 'cruise'
    if (i < buildMax) return 'build'
    return 'peak'
  }

  return {
    cue: () => activeCue,
    moods: () => cueMoods(activeCue),
    request: (next, req) => commit(next, req?.force === true),
    update: (intensity, tension = 0) =>
      commit(pickWithHysteresis(intensity, tension)),
  }
}
