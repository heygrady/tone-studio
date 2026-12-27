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
