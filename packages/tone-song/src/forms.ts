import type { Rng } from '@heygrady/tone-math'
import type { StyleName } from './reinterpretSheet.js'
import type { SectionRole } from './types.js'

/** Built-in declarative macro-form blueprints for 64-bar assembled songs. */
export const FORM_NAMES = [
  'progressive',
  'verse-chorus',
  'ambient-drift',
  'driving-opener',
] as const

export type FormName = (typeof FORM_NAMES)[number]

/** Harmonic role guiding progression selection per section. */
export type HarmonyRole = 'slow' | 'period' | 'tension' | 'resolve'

/** Specification for a single section within a declarative song form blueprint. */
export interface FormSectionSpec {
  /** Section name (lowercase letters, digits, hyphens). */
  readonly name: string
  /** Semantic structural role driving risers, impacts, and pocket drops. */
  readonly role: SectionRole
  /** Section length in bars. */
  readonly bars: number
  /** Harmonic progression role to pick from the library. */
  readonly harmonyRole: HarmonyRole
  /** Drum density/feel for this section. */
  readonly drums: 'none' | 'calm' | 'core'
  /** Optional pre-drop drum breath length (bars dropped from the end of drums). */
  readonly drumBreathBars?: number
  /** Whether fills play in this section (and optional slice size). */
  readonly fill: 'none' | 'intro' | 'break' | 'full'
  /** Bass layer style (`'intro-late'` enters halfway through the section). */
  readonly bass: 'intro' | 'intro-late' | 'core'
  /** Chords layer style. */
  readonly chords: 'intro' | 'core'
  /** Arpeggio layer style (`'intro-outro'` trims the final 2 bars). */
  readonly arp: 'intro' | 'intro-outro' | 'core'
  /** Which lead motifs play in this section. */
  readonly lead: 'none' | 'a' | 'b' | 'ab'
  /** Continuous mood envelopes for this section. */
  readonly moods: {
    readonly energy: readonly [number, number]
    readonly density: readonly [number, number]
    readonly brightness: readonly [number, number]
    readonly space: readonly [number, number]
    readonly tensionDelta: number
    readonly variation: number
  }
}

/** A complete 64-bar song architecture blueprint. */
export interface FormBlueprint {
  readonly name: FormName
  readonly description: string
  readonly phrase: number
  readonly loop: string
  readonly sections: readonly FormSectionSpec[]
}

/** All four built-in declarative 64-bar song forms. */
export const FORMS: Record<FormName, FormBlueprint> = {
  progressive: {
    name: 'progressive',
    description:
      'Slow-burn build through intro, build, cruise, breakdown, peak, and outro',
    phrase: 8,
    loop: 'cruise',
    sections: [
      {
        name: 'intro',
        role: 'intro',
        bars: 8,
        harmonyRole: 'slow',
        drums: 'none',
        fill: 'intro',
        bass: 'intro-late',
        chords: 'intro',
        arp: 'intro',
        lead: 'none',
        moods: {
          energy: [0.42, 0.54],
          density: [0.44, 0.62],
          brightness: [0.36, 0.5],
          space: [0.88, 0.72],
          tensionDelta: 0,
          variation: 0.2,
        },
      },
      {
        name: 'build',
        role: 'build',
        bars: 8,
        harmonyRole: 'tension',
        drums: 'core',
        drumBreathBars: 2,
        fill: 'full',
        bass: 'core',
        chords: 'core',
        arp: 'core',
        lead: 'none',
        moods: {
          energy: [0.54, 0.68],
          density: [0.62, 0.8],
          brightness: [0.5, 0.62],
          space: [0.72, 0.62],
          tensionDelta: 0.08,
          variation: 0.35,
        },
      },
      {
        name: 'cruise',
        role: 'peak',
        bars: 16,
        harmonyRole: 'period',
        drums: 'core',
        drumBreathBars: 2,
        fill: 'full',
        bass: 'core',
        chords: 'core',
        arp: 'core',
        lead: 'a',
        moods: {
          energy: [0.68, 0.82],
          density: [0.8, 0.92],
          brightness: [0.62, 0.72],
          space: [0.62, 0.56],
          tensionDelta: 0.12,
          variation: 0.45,
        },
      },
      {
        name: 'breakdown',
        role: 'breakdown',
        bars: 8,
        harmonyRole: 'resolve',
        drums: 'calm',
        drumBreathBars: 2,
        fill: 'break',
        bass: 'intro',
        chords: 'intro',
        arp: 'intro',
        lead: 'none',
        moods: {
          energy: [0.82, 0.5],
          density: [0.92, 0.56],
          brightness: [0.72, 0.44],
          space: [0.56, 0.84],
          tensionDelta: 0,
          variation: 0.25,
        },
      },
      {
        name: 'peak',
        role: 'peak',
        bars: 16,
        harmonyRole: 'period',
        drums: 'core',
        drumBreathBars: 2,
        fill: 'full',
        bass: 'core',
        chords: 'core',
        arp: 'core',
        lead: 'ab',
        moods: {
          energy: [0.5, 0.88],
          density: [0.56, 0.95],
          brightness: [0.44, 0.74],
          space: [0.84, 0.54],
          tensionDelta: 0.18,
          variation: 0.48,
        },
      },
      {
        name: 'outro',
        role: 'outro',
        bars: 8,
        harmonyRole: 'resolve',
        drums: 'none',
        fill: 'none',
        bass: 'intro',
        chords: 'intro',
        arp: 'intro-outro',
        lead: 'none',
        moods: {
          energy: [0.88, 0.54],
          density: [0.95, 0.62],
          brightness: [0.74, 0.5],
          space: [0.54, 0.72],
          tensionDelta: 0,
          variation: 0.2,
        },
      },
    ],
  },
  'verse-chorus': {
    name: 'verse-chorus',
    description:
      'Punchy A-B-A-B pop-synthwave form with 4-bar phrasing and bold choruses',
    phrase: 4,
    loop: 'verse-a',
    sections: [
      {
        name: 'intro',
        role: 'intro',
        bars: 4,
        harmonyRole: 'resolve',
        drums: 'none',
        fill: 'intro',
        bass: 'intro',
        chords: 'intro',
        arp: 'intro',
        lead: 'none',
        moods: {
          energy: [0.46, 0.56],
          density: [0.5, 0.66],
          brightness: [0.42, 0.54],
          space: [0.8, 0.66],
          tensionDelta: 0,
          variation: 0.2,
        },
      },
      {
        name: 'verse-a',
        role: 'verse',
        bars: 8,
        harmonyRole: 'resolve',
        drums: 'calm',
        fill: 'break',
        bass: 'core',
        chords: 'core',
        arp: 'core',
        lead: 'a',
        moods: {
          energy: [0.56, 0.68],
          density: [0.66, 0.8],
          brightness: [0.54, 0.62],
          space: [0.66, 0.58],
          tensionDelta: 0.08,
          variation: 0.35,
        },
      },
      {
        name: 'chorus-a',
        role: 'peak',
        bars: 12,
        harmonyRole: 'tension',
        drums: 'core',
        drumBreathBars: 2,
        fill: 'full',
        bass: 'core',
        chords: 'core',
        arp: 'core',
        lead: 'ab',
        moods: {
          energy: [0.68, 0.86],
          density: [0.8, 0.94],
          brightness: [0.62, 0.74],
          space: [0.58, 0.52],
          tensionDelta: 0.16,
          variation: 0.45,
        },
      },
      {
        name: 'verse-b',
        role: 'verse',
        bars: 8,
        harmonyRole: 'period',
        drums: 'core',
        fill: 'break',
        bass: 'core',
        chords: 'core',
        arp: 'core',
        lead: 'b',
        moods: {
          energy: [0.86, 0.64],
          density: [0.94, 0.76],
          brightness: [0.74, 0.58],
          space: [0.52, 0.64],
          tensionDelta: 0.1,
          variation: 0.4,
        },
      },
      {
        name: 'breakdown',
        role: 'breakdown',
        bars: 8,
        harmonyRole: 'slow',
        drums: 'calm',
        drumBreathBars: 2,
        fill: 'break',
        bass: 'intro',
        chords: 'intro',
        arp: 'intro',
        lead: 'none',
        moods: {
          energy: [0.64, 0.48],
          density: [0.76, 0.54],
          brightness: [0.58, 0.42],
          space: [0.64, 0.84],
          tensionDelta: 0,
          variation: 0.25,
        },
      },
      {
        name: 'chorus-b',
        role: 'peak',
        bars: 16,
        harmonyRole: 'period',
        drums: 'core',
        drumBreathBars: 2,
        fill: 'full',
        bass: 'core',
        chords: 'core',
        arp: 'core',
        lead: 'ab',
        moods: {
          energy: [0.48, 0.9],
          density: [0.54, 0.96],
          brightness: [0.42, 0.76],
          space: [0.84, 0.5],
          tensionDelta: 0.18,
          variation: 0.5,
        },
      },
      {
        name: 'outro',
        role: 'outro',
        bars: 8,
        harmonyRole: 'resolve',
        drums: 'none',
        fill: 'none',
        bass: 'intro',
        chords: 'intro',
        arp: 'intro-outro',
        lead: 'none',
        moods: {
          energy: [0.9, 0.56],
          density: [0.96, 0.66],
          brightness: [0.76, 0.54],
          space: [0.5, 0.66],
          tensionDelta: 0,
          variation: 0.2,
        },
      },
    ],
  },
  'ambient-drift': {
    name: 'ambient-drift',
    description:
      'Spacious planetary and menu drift with long 16-bar harmonic horizons',
    phrase: 8,
    loop: 'swell',
    sections: [
      {
        name: 'drift-a',
        role: 'intro',
        bars: 16,
        harmonyRole: 'slow',
        drums: 'none',
        fill: 'none',
        bass: 'intro-late',
        chords: 'intro',
        arp: 'intro',
        lead: 'none',
        moods: {
          energy: [0.38, 0.48],
          density: [0.38, 0.52],
          brightness: [0.32, 0.46],
          space: [0.92, 0.84],
          tensionDelta: 0,
          variation: 0.2,
        },
      },
      {
        name: 'swell',
        role: 'build',
        bars: 16,
        harmonyRole: 'period',
        drums: 'calm',
        fill: 'intro',
        bass: 'intro',
        chords: 'intro',
        arp: 'core',
        lead: 'a',
        moods: {
          energy: [0.48, 0.62],
          density: [0.52, 0.68],
          brightness: [0.46, 0.6],
          space: [0.84, 0.76],
          tensionDelta: 0.08,
          variation: 0.3,
        },
      },
      {
        name: 'drift-b',
        role: 'breakdown',
        bars: 16,
        harmonyRole: 'resolve',
        drums: 'none',
        fill: 'none',
        bass: 'intro',
        chords: 'intro',
        arp: 'intro',
        lead: 'b',
        moods: {
          energy: [0.62, 0.46],
          density: [0.68, 0.5],
          brightness: [0.6, 0.44],
          space: [0.76, 0.88],
          tensionDelta: 0.04,
          variation: 0.25,
        },
      },
      {
        name: 'glow',
        role: 'outro',
        bars: 16,
        harmonyRole: 'slow',
        drums: 'none',
        fill: 'none',
        bass: 'intro',
        chords: 'intro',
        arp: 'intro-outro',
        lead: 'none',
        moods: {
          energy: [0.46, 0.48],
          density: [0.5, 0.52],
          brightness: [0.44, 0.46],
          space: [0.88, 0.84],
          tensionDelta: 0,
          variation: 0.18,
        },
      },
    ],
  },
  'driving-opener': {
    name: 'driving-opener',
    description:
      'Immediate high-energy action form opening with a tight 4-bar pickup straight into drive',
    phrase: 8,
    loop: 'drive',
    sections: [
      {
        name: 'pickup',
        role: 'build',
        bars: 4,
        harmonyRole: 'tension',
        drums: 'calm',
        fill: 'full',
        bass: 'core',
        chords: 'core',
        arp: 'core',
        lead: 'none',
        moods: {
          energy: [0.62, 0.74],
          density: [0.72, 0.84],
          brightness: [0.54, 0.64],
          space: [0.56, 0.48],
          tensionDelta: 0.1,
          variation: 0.25,
        },
      },
      {
        name: 'drive',
        role: 'peak',
        bars: 16,
        harmonyRole: 'period',
        drums: 'core',
        drumBreathBars: 2,
        fill: 'full',
        bass: 'core',
        chords: 'core',
        arp: 'core',
        lead: 'a',
        moods: {
          energy: [0.74, 0.86],
          density: [0.84, 0.94],
          brightness: [0.64, 0.74],
          space: [0.48, 0.42],
          tensionDelta: 0.14,
          variation: 0.45,
        },
      },
      {
        name: 'lift',
        role: 'peak',
        bars: 8,
        harmonyRole: 'tension',
        drums: 'core',
        drumBreathBars: 2,
        fill: 'full',
        bass: 'core',
        chords: 'core',
        arp: 'core',
        lead: 'ab',
        moods: {
          energy: [0.86, 0.92],
          density: [0.94, 0.98],
          brightness: [0.74, 0.8],
          space: [0.42, 0.38],
          tensionDelta: 0.2,
          variation: 0.5,
        },
      },
      {
        name: 'drop-break',
        role: 'breakdown',
        bars: 4,
        harmonyRole: 'resolve',
        drums: 'none',
        fill: 'break',
        bass: 'intro',
        chords: 'intro',
        arp: 'intro',
        lead: 'none',
        moods: {
          energy: [0.92, 0.58],
          density: [0.98, 0.62],
          brightness: [0.8, 0.48],
          space: [0.38, 0.72],
          tensionDelta: 0.08,
          variation: 0.25,
        },
      },
      {
        name: 'peak',
        role: 'peak',
        bars: 16,
        harmonyRole: 'period',
        drums: 'core',
        drumBreathBars: 2,
        fill: 'full',
        bass: 'core',
        chords: 'core',
        arp: 'core',
        lead: 'ab',
        moods: {
          energy: [0.58, 0.95],
          density: [0.62, 0.98],
          brightness: [0.48, 0.8],
          space: [0.72, 0.4],
          tensionDelta: 0.2,
          variation: 0.5,
        },
      },
      {
        name: 'drive-out',
        role: 'outro',
        bars: 16,
        harmonyRole: 'resolve',
        drums: 'core',
        fill: 'full',
        bass: 'core',
        chords: 'core',
        arp: 'core',
        lead: 'b',
        moods: {
          energy: [0.95, 0.74],
          density: [0.98, 0.84],
          brightness: [0.8, 0.64],
          space: [0.4, 0.48],
          tensionDelta: 0.1,
          variation: 0.4,
        },
      },
    ],
  },
}

const STYLE_FORMS: Record<StyleName, readonly FormName[]> = {
  nightdrive: ['progressive', 'verse-chorus', 'driving-opener'],
  grid: ['progressive', 'driving-opener'],
  outrun: ['verse-chorus', 'driving-opener', 'progressive'],
  ambient: ['ambient-drift'],
  dreamwave: ['ambient-drift', 'progressive', 'verse-chorus'],
  darksynth: ['driving-opener', 'progressive'],
  starlight: ['verse-chorus', 'progressive', 'driving-opener'],
}

/** Pick an appropriate macro-form blueprint for a style deterministically. */
export function pickFormForStyle(style: StyleName, rng: Rng): FormName {
  const pool = STYLE_FORMS[style]
  return pool[Math.floor(rng.next() * pool.length)] ?? 'progressive'
}
