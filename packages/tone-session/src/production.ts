import type { HumanizeOptions } from '@heygrady/tone-song'

/** Calibrated studio groove humanization defaults. */
export const STUDIO_HUMANIZE: Readonly<HumanizeOptions> = {
  timing: 0.025,
  velocity: 0.06,
  swing: 0,
}

/** Default laid-back snare/clap backbeat pocket delay on beats 2 & 4, in ms. */
export const BACKBEAT_DELAY_MS = 5.5

/**
 * Tempo-proportional and style-aware backbeat pocket delay on beats 2 & 4, in ms.
 * - Warm/dreamy styles (`nightdrive`, `dreamwave`, `starlight`, `ambient`) lay
 *   the backbeat back by ~`1.1%` of a beat (~`5.5ms` at 120 BPM).
 * - Tight electronic styles (`grid`, `darksynth`, `outrun`) lock dead-on at `0ms`.
 */
export function backbeatDelayForStyle(style?: string, tempo = 120): number {
  switch (style) {
    case 'dreamwave':
    case 'nightdrive':
    case 'starlight':
    case 'ambient': {
      const bpm = Math.max(40, Math.min(240, tempo))
      const beatMs = 60_000 / bpm
      return Math.round(beatMs * 0.011 * 10) / 10
    }
    case 'grid':
    case 'darksynth':
    case 'outrun':
    default:
      return 0
  }
}

/**
 * Style-aware ascending micro-strum roll between simultaneous chord tones, in ms.
 * - Warm/dreamy styles (`dreamwave`, `nightdrive`, `starlight`, `ambient`) get
 *   a gentle `6..9ms` roll so keys and pads feel played instead of block-stamped.
 * - Tight electronic styles (`grid`, `darksynth`, `outrun`) lock at `0ms`.
 */
export function chordStrumForStyle(style?: string): number {
  switch (style) {
    case 'ambient':
      return 9
    case 'dreamwave':
      return 8
    case 'starlight':
      return 7
    case 'nightdrive':
      return 6
    case 'grid':
    case 'darksynth':
    case 'outrun':
    default:
      return 0
  }
}

/**
 * Style-aware studio groove & swing defaults.
 * - Warm/dreamy styles (`nightdrive`, `dreamwave`, `starlight`, `ambient`) get
 *   subtle pocket swing (`0.04..0.08`).
 * - Driving electronic styles (`outrun`, `grid`, `darksynth`) lock tight (`0`).
 */
export function grooveForStyle(style?: string): Readonly<HumanizeOptions> {
  switch (style) {
    case 'dreamwave':
      return { timing: 0.03, velocity: 0.07, swing: 0.08 }
    case 'nightdrive':
      return { timing: 0.025, velocity: 0.06, swing: 0.06 }
    case 'starlight':
      return { timing: 0.025, velocity: 0.06, swing: 0.05 }
    case 'ambient':
      return { timing: 0.035, velocity: 0.08, swing: 0.04 }
    case 'grid':
    case 'darksynth':
    case 'outrun':
    default:
      return STUDIO_HUMANIZE
  }
}

/** Fine-grained production pipeline toggles for `<Soundtrack>` and `songSession`. */
export interface ProductionOptions {
  /** Groove humanization (`true` uses `STUDIO_HUMANIZE`, `false` disables). */
  readonly humanize?: boolean | HumanizeOptions | undefined
  /** Automated transition risers, swells, and sub-boom drop impacts. */
  readonly effects?: boolean | undefined
  /** Arrangement breathing (lead/arp conversation and 2-beat pocket drops). */
  readonly breathe?: boolean | undefined
  /** Structural interlocking (melody-aware voicing, lead-arp hocket, kick-locked bass). */
  readonly interlock?: boolean | undefined
  /** Per-song deterministic Timbral DNA strength (`true` = 1, `false` = 0, or `0..1`). */
  readonly timbreDna?: boolean | number | undefined
}

/**
 * High-level production preset or custom pipeline overrides for `<Soundtrack>`
 * and `songSession`.
 * - `'studio'` (default): full calibrated studio pipeline (`effects`, `breathe`,
 *   `interlock`, `timbreDna`, and subtle `humanize`).
 * - `'raw'`: disables all production layers for raw score/note auditioning.
 */
export type ProductionMode = 'studio' | 'raw' | ProductionOptions

/** Resolved numeric/boolean production settings consumed internally. */
export interface ResolvedProduction {
  readonly humanize: HumanizeOptions | undefined
  readonly effects: boolean
  readonly breathe: boolean
  readonly interlock: boolean
  readonly timbreDna: number
}

const RAW_PRODUCTION: ResolvedProduction = {
  humanize: undefined,
  effects: false,
  breathe: false,
  interlock: false,
  timbreDna: 0,
}

/** Calibrated studio production defaults. */
export const STUDIO_PRODUCTION: ResolvedProduction = {
  humanize: STUDIO_HUMANIZE,
  effects: true,
  breathe: true,
  interlock: true,
  timbreDna: 1,
}

const normalizeDna = (value: boolean | number | undefined): number => {
  if (value === undefined || value === false) return 0
  if (value === true) return 1
  return Math.min(1, Math.max(0, value))
}

const normalizeHumanize = (
  value: boolean | HumanizeOptions | undefined
): HumanizeOptions | undefined => {
  if (value === undefined || value === false) return undefined
  if (value === true) return STUDIO_HUMANIZE
  return value
}

/** Resolve `production` preset plus optional fine-grained prop overrides. */
export function resolveProduction(
  production: ProductionMode | undefined,
  overrides: ProductionOptions = {}
): ResolvedProduction {
  const base: ResolvedProduction =
    production === 'raw'
      ? RAW_PRODUCTION
      : production === 'studio' || production === undefined
        ? STUDIO_PRODUCTION
        : {
            humanize:
              production.humanize === undefined
                ? STUDIO_PRODUCTION.humanize
                : normalizeHumanize(production.humanize),
            effects: production.effects ?? STUDIO_PRODUCTION.effects,
            breathe: production.breathe ?? STUDIO_PRODUCTION.breathe,
            interlock: production.interlock ?? STUDIO_PRODUCTION.interlock,
            timbreDna:
              production.timbreDna === undefined
                ? STUDIO_PRODUCTION.timbreDna
                : normalizeDna(production.timbreDna),
          }

  return {
    humanize:
      overrides.humanize === undefined
        ? base.humanize
        : normalizeHumanize(overrides.humanize),
    effects: overrides.effects ?? base.effects,
    breathe: overrides.breathe ?? base.breathe,
    interlock: overrides.interlock ?? base.interlock,
    timbreDna:
      overrides.timbreDna === undefined
        ? base.timbreDna
        : normalizeDna(overrides.timbreDna),
  }
}
