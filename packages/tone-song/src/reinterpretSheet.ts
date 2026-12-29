import { keyOf } from './harmony/key.js'
import { findPattern } from './makeLibrary.js'
import {
  type Layer,
  type Library,
  type Mood,
  MOODS,
  PATTERN_PARTS,
  type PatternPart,
  type Ramp,
  type Section,
  type SectionMoods,
  type SongSheet,
} from './types.js'

/** How a style transforms one mood across every section. */
export interface StyleMoodShift {
  /** Multiplier applied before adding `offset`. Defaults to `1`. */
  scale?: number
  /** Offset added after scaling. Defaults to `0`. */
  offset?: number
  /** Minimum allowed value after scaling and offsetting. Defaults to `0`. */
  min?: number
  /** Maximum allowed value after scaling and offsetting. Defaults to `1`. */
  max?: number
}

/** A reusable musical style transform that re-interprets any song sheet. */
export interface StyleProfile {
  /** Style identifier (lowercase letters, digits, hyphens). */
  name: string
  /** Short description of the resulting feel. */
  description: string
  /** Tempo scaling and bounds, in BPM. */
  tempo: {
    scale: number
    min: number
    max: number
  }
  /** Optional relative transposition in semitones (preserves mode). */
  transpose?: number
  /** Mood envelope transforms applied to both static values and ramps. */
  moods: Partial<Record<Mood, StyleMoodShift>>
  /** Optional parts removed entirely (for example, drums in beatless ambient). */
  dropParts?: readonly PatternPart[]
  /**
   * Optional dynamic drum restraint: when a section's average energy (after style
   * shifts) is below `belowEnergy`, swap busy drums for restrained patterns; below
   * `dropBelow`, withhold drums and fills altogether.
   */
  calmDrums?: {
    belowEnergy: number
    dropBelow?: number
    patterns: readonly string[]
  }
  /**
   * Pattern substitutions per part. Applied only when a replacement pattern exists in
   * `options.library` with the matching part; otherwise the original pattern is kept.
   */
  swapPatterns?: Partial<Record<PatternPart, Record<string, readonly string[]>>>
}

/** Options for re-interpreting a song sheet into another style. */
export interface ReinterpretOptions {
  /** Library used to verify pattern substitutions. */
  library?: Library
  /** Override the resulting sheet name. Defaults to `${sheet.name}-${style.name}`. */
  name?: string
  /** Override the style's relative key transposition, in semitones. */
  transpose?: number
  /** Override the resulting sheet seed. */
  seed?: string
  /** Keep drums and fills even if the style normally drops them. */
  keepDrums?: boolean
  /** Keep curated section patterns intact (only shape moods, key, and tempo). */
  preservePatterns?: boolean
}

export const STYLE_NAMES = [
  'outrun',
  'ambient',
  'dreamwave',
  'darksynth',
  'starlight',
  'grid',
  'nightdrive',
  'disco',
  'space-prog',
] as const

export type StyleName = (typeof STYLE_NAMES)[number]

/** Built-in style presets for re-interpreting any sheet in the library. */
export const STYLES: Record<StyleName, StyleProfile> = {
  outrun: {
    name: 'outrun',
    description:
      'Classic driving synthwave with four-on-the-floor pulse and balanced brightness',
    tempo: { scale: 1, min: 96, max: 118 },
    moods: {},
    swapPatterns: {
      drums: {
        'soft-1': ['drive-1', 'walk-1'],
        'walk-1': ['drive-1', 'cruise-1'],
        'half-1': ['drive-1', 'toms-groove-1'],
      },
      bass: {
        'drone-1': ['glide-1', 'roll-1'],
        'breathe-1': ['roll-1', 'octaves-1'],
      },
      chords: {
        'halo-1': ['hold-1', 'swell-1'],
      },
    },
  },
  ambient: {
    name: 'ambient',
    description:
      'Slow, beatless, cavernous textures with sparse arpeggios and wide pads',
    tempo: { scale: 0.78, min: 64, max: 86 },
    moods: {
      energy: { scale: 0.55, max: 0.45 },
      density: { scale: 0.5, max: 0.5 },
      tension: { scale: 0.65, max: 0.5 },
      brightness: { scale: 0.75, min: 0.15, max: 0.65 },
      space: { scale: 0.4, offset: 0.55, min: 0.75, max: 1 },
      variation: { scale: 0.7, max: 0.35 },
    },
    dropParts: ['drums', 'fill'],
    swapPatterns: {
      bass: {
        'roll-1': ['drone-1', 'breathe-1'],
        'octaves-1': ['drone-1', 'breathe-1'],
        'gallop-1': ['drone-1'],
        'stab-1': ['drone-1'],
        'bounce-1': ['breathe-1', 'drone-1'],
        'climb-1': ['breathe-1'],
        'glide-1': ['drone-1'],
        'step-1': ['breathe-1', 'drone-1'],
      },
      chords: {
        'pulse-1': ['swell-1', 'halo-1'],
        'chop-1': ['swell-1', 'halo-1'],
        'clave-1': ['swell-1'],
        'push-1': ['swell-1', 'hold-1'],
        'anthem-1': ['swell-1'],
        'hold-1': ['swell-1', 'halo-1'],
        'breathe-chords-1': ['swell-1'],
      },
      arp: {
        'rise-1': ['rain-1', 'drift-arp-1'],
        'fall-1': ['rain-1', 'drift-arp-1'],
        'dart-1': ['rain-1'],
        'wave-1': ['drift-arp-1', 'rain-1'],
        'orbit-arp-1': ['drift-arp-1', 'rain-1'],
        'pendulum-1': ['drift-arp-1'],
        'spark-1': ['rain-1', 'drift-arp-1'],
        'gleam-1': ['rain-1', 'drift-arp-1'],
      },
      lead: {
        'strike-1': ['sigh-1', 'echo-1'],
        'stride-1': ['sigh-1', 'echo-1'],
        'apex-1': ['sigh-1', 'long-1'],
        'hook-1': ['echo-1', 'sigh-1'],
        'beacon-1': ['sigh-1', 'echo-1'],
        'call-1': ['echo-1'],
      },
    },
  },
  dreamwave: {
    name: 'dreamwave',
    description:
      'Warm, hazy, half-time synth nostalgia with lush reverb and unhurried motion',
    tempo: { scale: 0.88, min: 80, max: 100 },
    moods: {
      energy: { scale: 0.75, offset: -0.05, max: 0.7 },
      density: { scale: 0.8, max: 0.8 },
      tension: { scale: 0.85, max: 0.6 },
      brightness: { scale: 0.9, offset: 0.05, min: 0.35, max: 0.85 },
      space: { scale: 0.55, offset: 0.4, min: 0.6, max: 0.95 },
      variation: { scale: 0.9, max: 0.5 },
    },
    swapPatterns: {
      drums: {
        'drive-1': ['half-1', 'walk-1'],
        'drive-2': ['half-1', 'walk-1'],
        'rush-1': ['half-1', 'toms-groove-1'],
        'break-1': ['half-1', 'walk-1'],
        'toms-groove-1': ['half-1'],
        'cruise-1': ['walk-1', 'half-1'],
        'soar-1': ['walk-1', 'half-1'],
      },
      fill: {
        'snares-1': ['whisper-1', 'bell-1'],
        'stutter-1': ['whisper-1', 'bell-1'],
        'build-1': ['bell-1', 'toms-1'],
        'cascade-1': ['bell-1', 'whisper-1'],
        'gap-1': ['whisper-1'],
        'lift-1': ['bell-1', 'whisper-1'],
      },
      bass: {
        'roll-1': ['glide-1', 'breathe-1'],
        'gallop-1': ['glide-1', 'step-1'],
        'stab-1': ['breathe-1', 'glide-1'],
        'octaves-1': ['step-1', 'glide-1'],
        'bounce-1': ['step-1', 'breathe-1'],
        'climb-1': ['step-1', 'glide-1'],
      },
      chords: {
        'chop-1': ['swell-1', 'breathe-chords-1'],
        'pulse-1': ['breathe-chords-1', 'swell-1'],
        'clave-1': ['breathe-chords-1', 'hold-1'],
        'push-1': ['hold-1', 'swell-1'],
        'anthem-1': ['hold-1', 'swell-1'],
      },
      arp: {
        'rise-1': ['wave-1', 'drift-arp-1'],
        'fall-1': ['wave-1', 'drift-arp-1'],
        'dart-1': ['orbit-arp-1', 'drift-arp-1'],
      },
      lead: {
        'strike-1': ['horizon-lead-1', 'sigh-1'],
        'stride-1': ['echo-1', 'horizon-lead-1'],
      },
    },
  },
  darksynth: {
    name: 'darksynth',
    description:
      'Heavy, tense, syncopated nocturnal drive shifted down a whole step',
    tempo: { scale: 1.12, min: 108, max: 132 },
    transpose: -2,
    moods: {
      energy: { scale: 0.7, offset: 0.3, min: 0.5, max: 1 },
      density: { scale: 0.7, offset: 0.25, min: 0.55, max: 1 },
      tension: { scale: 0.75, offset: 0.25, min: 0.45, max: 0.95 },
      brightness: { scale: 0.75, offset: -0.05, min: 0.25, max: 0.8 },
      space: { scale: 0.65, offset: -0.1, min: 0.2, max: 0.65 },
      variation: { scale: 0.8, offset: 0.15, min: 0.25, max: 0.75 },
    },
    swapPatterns: {
      drums: {
        'soft-1': ['toms-groove-1', 'break-1'],
        'half-1': ['toms-groove-1', 'break-1'],
        'walk-1': ['break-1', 'rush-1'],
        'drive-1': ['rush-1', 'break-1'],
        'cruise-1': ['rush-1', 'drive-2'],
        'soar-1': ['rush-1', 'drive-2'],
      },
      fill: {
        'whisper-1': ['stutter-1', 'toms-1'],
        'bell-1': ['stutter-1', 'cascade-1'],
        'lift-1': ['stutter-1', 'snares-1'],
      },
      bass: {
        'drone-1': ['stab-1', 'gallop-1'],
        'breathe-1': ['stab-1', 'roll-1'],
        'glide-1': ['stab-1', 'gallop-1'],
        'octaves-1': ['gallop-1', 'roll-1'],
        'bounce-1': ['stab-1', 'gallop-1'],
        'step-1': ['gallop-1', 'roll-1'],
      },
      chords: {
        'halo-1': ['clave-1', 'push-1'],
        'swell-1': ['clave-1', 'hold-1'],
        'breathe-chords-1': ['chop-1', 'clave-1'],
        'hold-1': ['chop-1', 'push-1'],
        'pulse-1': ['chop-1', 'clave-1'],
      },
      arp: {
        'rain-1': ['fall-1', 'dart-1'],
        'drift-arp-1': ['fall-1', 'dart-1'],
        'wave-1': ['fall-1', 'dart-1'],
        'rise-1': ['dart-1', 'fall-1'],
        'spark-1': ['dart-1', 'fall-1'],
        'gleam-1': ['dart-1', 'fall-1'],
      },
      lead: {
        'sigh-1': ['strike-1', 'stride-1'],
        'echo-1': ['strike-1', 'stride-1'],
        'beacon-1': ['strike-1', 'apex-1'],
        'horizon-lead-1': ['strike-1', 'long-1'],
      },
    },
  },
  starlight: {
    name: 'starlight',
    description:
      'Bright, soaring, shimmering uplift shifted up a whole step with airy space',
    tempo: { scale: 1.05, min: 100, max: 122 },
    transpose: 2,
    moods: {
      energy: { scale: 0.85, offset: 0.1, min: 0.35, max: 0.95 },
      density: { scale: 0.9, offset: 0.05, min: 0.4, max: 0.95 },
      tension: { scale: 0.75, max: 0.65 },
      brightness: { scale: 0.55, offset: 0.4, min: 0.6, max: 1 },
      space: { scale: 0.7, offset: 0.15, min: 0.4, max: 0.85 },
      variation: { scale: 0.9, max: 0.6 },
    },
    swapPatterns: {
      drums: {
        'rush-1': ['soar-1', 'cruise-1'],
        'break-1': ['soar-1', 'cruise-1'],
        'half-1': ['walk-1', 'cruise-1'],
        'toms-groove-1': ['cruise-1', 'soar-1'],
      },
      fill: {
        'stutter-1': ['bell-1', 'lift-1'],
        'gap-1': ['bell-1', 'lift-1'],
      },
      bass: {
        'stab-1': ['bounce-1', 'octaves-1'],
        'gallop-1': ['climb-1', 'octaves-1'],
      },
      chords: {
        'chop-1': ['anthem-1', 'breathe-chords-1'],
        'clave-1': ['anthem-1', 'push-1'],
      },
      arp: {
        'fall-1': ['gleam-1', 'orbit-arp-1'],
        'dart-1': ['gleam-1', 'rise-1'],
        'rain-1': ['gleam-1', 'drift-arp-1'],
      },
      lead: {
        'strike-1': ['beacon-1', 'apex-1'],
        'sigh-1': ['beacon-1', 'echo-1'],
      },
    },
  },
  grid: {
    name: 'grid',
    description:
      'Cinematic hypnotic 16th-note pulse with deep solemn bass/chords and dynamic drum surges',
    tempo: { scale: 0.98, min: 92, max: 116 },
    moods: {
      energy: { scale: 0.85, offset: 0.08, min: 0.35, max: 0.98 },
      density: { scale: 0.88, offset: 0.1, min: 0.45, max: 1 },
      tension: { scale: 0.85, offset: 0.18, min: 0.4, max: 0.95 },
      brightness: { scale: 0.82, offset: 0.04, min: 0.3, max: 0.88 },
      space: { scale: 0.65, offset: 0.25, min: 0.45, max: 0.9 },
      variation: { scale: 0.8, offset: 0.05, min: 0.2, max: 0.65 },
    },
    calmDrums: {
      belowEnergy: 0.65,
      dropBelow: 0.48,
      patterns: ['taiko-1', 'pulse-drums-1'],
    },
    swapPatterns: {
      drums: {
        'soft-1': ['taiko-1', 'pulse-drums-1'],
        'half-1': ['taiko-1', 'pulse-drums-1'],
        'walk-1': ['pulse-drums-1', 'taiko-1'],
        'drive-1': ['pulse-drums-1', 'taiko-1'],
        'cruise-1': ['soar-1', 'taiko-1'],
        'toms-groove-1': ['taiko-1', 'rush-1'],
        'break-1': ['rush-1', 'taiko-1'],
      },
      fill: {
        'whisper-1': ['thunder-1', 'whisper-1'],
        'toms-1': ['thunder-1', 'cascade-1'],
        'lift-1': ['thunder-1', 'build-1'],
        'bell-1': ['thunder-1', 'bell-1'],
        'snares-1': ['thunder-1', 'build-1'],
      },
      bass: {
        'drone-1': ['sub-pulse-1', 'drone-1'],
        'breathe-1': ['sub-pulse-1', 'glide-1'],
        'glide-1': ['sub-pulse-1', 'roll-1'],
        'step-1': ['sub-pulse-1', 'roll-1'],
        'bounce-1': ['sub-pulse-1', 'gallop-1'],
        'octaves-1': ['sub-pulse-1', 'climb-1'],
      },
      chords: {
        'halo-1': ['solemn-1', 'swell-1'],
        'swell-1': ['solemn-1', 'swell-1'],
        'hold-1': ['solemn-1', 'hold-1'],
        'breathe-chords-1': ['solemn-1', 'anthem-1'],
        'pulse-1': ['anthem-1', 'solemn-1'],
        'push-1': ['anthem-1', 'solemn-1'],
      },
      arp: {
        'rain-1': ['motor-1', 'drift-arp-1'],
        'drift-arp-1': ['motor-1', 'spiral-1'],
        'wave-1': ['spiral-1', 'motor-1'],
        'orbit-arp-1': ['spiral-1', 'motor-1'],
        'pendulum-1': ['motor-1', 'spiral-1'],
        'spark-1': ['motor-1', 'spiral-1'],
        'rise-1': ['spiral-1', 'motor-1'],
        'fall-1': ['spiral-1', 'dart-1'],
        'gleam-1': ['spiral-1', 'gleam-1'],
      },
      lead: {
        'call-1': ['fanfare-1', 'long-1'],
        'hook-1': ['fanfare-1', 'apex-1'],
        'beacon-1': ['fanfare-1', 'apex-1'],
        'stride-1': ['fanfare-1', 'strike-1'],
        'horizon-lead-1': ['fanfare-1', 'long-1'],
      },
    },
  },
  nightdrive: {
    name: 'nightdrive',
    description:
      'Warm nocturnal neon-highway cruise with rolling bass, lush pads, hypnotic arps, and singing hooks',
    tempo: { scale: 0.96, min: 96, max: 108 },
    moods: {
      energy: { scale: 0.82, offset: 0.1, min: 0.45, max: 0.9 },
      density: { scale: 0.85, offset: 0.08, min: 0.5, max: 0.95 },
      tension: { scale: 0.85, offset: 0.12, min: 0.35, max: 0.72 },
      brightness: { scale: 0.72, offset: 0.05, min: 0.35, max: 0.72 },
      space: { scale: 0.55, offset: 0.35, min: 0.58, max: 0.9 },
      variation: { scale: 0.8, offset: 0.05, min: 0.2, max: 0.55 },
    },
    calmDrums: {
      belowEnergy: 0.56,
      dropBelow: 0.45,
      patterns: ['pulse-drums-1', 'soft-1'],
    },
    swapPatterns: {
      drums: {
        'rush-1': ['drive-1', 'cruise-1'],
        'break-1': ['drive-1', 'pulse-drums-1'],
        'soar-1': ['drive-2', 'cruise-1'],
        'soft-1': ['pulse-drums-1', 'half-1'],
      },
      fill: {
        'stutter-1': ['toms-1', 'lift-1'],
        'cascade-1': ['toms-1', 'snares-1'],
      },
      bass: {
        'stab-1': ['roll-1', 'glide-1'],
        'gallop-1': ['roll-1', 'octaves-1'],
        'drone-1': ['pedal-turn-1', 'glide-1'],
      },
      chords: {
        'chop-1': ['hold-1', 'swell-1'],
        'clave-1': ['hold-1', 'push-1'],
        'pulse-1': ['swell-1', 'push-1'],
      },
      arp: {
        'dart-1': ['motor-1', 'wave-1'],
        'fall-1': ['wave-1', 'orbit-arp-1'],
        'rise-1': ['motor-1', 'orbit-arp-1'],
      },
      lead: {
        'strike-1': ['skyline-lead-1', 'soar-lead-1'],
        'fanfare-1': ['soar-lead-1', 'requiem-1'],
      },
    },
  },
  disco: {
    name: 'disco',
    description:
      'Sophisticated Chic / French-house groove with crisp 4-on-the-floor pulse, octave slap bass, and syncopated guitar skank',
    tempo: { scale: 1.06, min: 114, max: 124 },
    moods: {
      energy: { scale: 0.9, offset: 0.08, min: 0.45, max: 0.95 },
      density: { scale: 0.9, offset: 0.05, min: 0.45, max: 0.92 },
      tension: { scale: 0.75, max: 0.65 },
      brightness: { scale: 0.8, offset: 0.15, min: 0.45, max: 0.92 },
      space: { scale: 0.65, offset: 0.1, min: 0.25, max: 0.7 },
      variation: { scale: 0.85, offset: 0.05, min: 0.25, max: 0.6 },
    },
  },
  'space-prog': {
    name: 'space-prog',
    description:
      'Atmospheric 80s Pink Floyd / space-prog synth-rock with spacious half-time pocket, echoing clean guitar arps, and soaring vocal leads',
    tempo: { scale: 0.84, min: 74, max: 102 },
    moods: {
      energy: { scale: 0.8, offset: -0.05, min: 0.25, max: 0.88 },
      density: { scale: 0.75, max: 0.78 },
      tension: { scale: 0.85, max: 0.75 },
      brightness: { scale: 0.85, min: 0.28, max: 0.82 },
      space: { scale: 0.5, offset: 0.4, min: 0.55, max: 0.96 },
      variation: { scale: 0.85, max: 0.55 },
    },
  },
}

const FLAT_TONICS = [
  'C',
  'Db',
  'D',
  'Eb',
  'E',
  'F',
  'Gb',
  'G',
  'Ab',
  'A',
  'Bb',
  'B',
] as const

const SHARP_TONICS = [
  'C',
  'C#',
  'D',
  'D#',
  'E',
  'F',
  'F#',
  'G',
  'G#',
  'A',
  'A#',
  'B',
] as const

const TEMPO_MIN = 40
const TEMPO_MAX = 220

function round3(value: number): number {
  return Math.round(value * 1000) / 1000
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

function shiftMoodValue(value: number, shift: StyleMoodShift): number {
  const scaled = value * (shift.scale ?? 1) + (shift.offset ?? 0)
  return round3(clamp(scaled, shift.min ?? 0, shift.max ?? 1))
}

function shiftMoodLevel(
  level: number | Ramp,
  shift: StyleMoodShift | undefined
): number | Ramp {
  if (!shift) return level
  if (typeof level === 'number') return shiftMoodValue(level, shift)
  return {
    from: shiftMoodValue(level.from, shift),
    to: shiftMoodValue(level.to, shift),
  }
}

function shiftMoods(
  moods: SectionMoods,
  transforms: StyleProfile['moods']
): SectionMoods {
  const next = { ...moods }
  for (const mood of MOODS) {
    next[mood] = shiftMoodLevel(moods[mood], transforms[mood])
  }
  return next
}

function transposeKey(keyText: string, semitones: number): string {
  if (semitones === 0) return keyText
  const key = keyOf({ key: keyText })
  const root = (((key.root + semitones) % 12) + 12) % 12
  const useSharps = key.tonic.includes('#')
  const tonics = useSharps ? SHARP_TONICS : FLAT_TONICS
  const tonic = tonics[root] ?? key.tonic
  return `${tonic} ${key.mode}`
}

function sanitizeName(name: string): string {
  return name
    .toLowerCase()
    .replaceAll(/[^a-z0-9-]+/g, '-')
    .replaceAll(/^-+|-+$/g, '')
}

function swapLayerPatterns(
  part: PatternPart,
  layer: Layer,
  style: StyleProfile,
  library: Library | undefined,
  maxBars: number,
  sheet: Pick<SongSheet, 'patterns' | 'progressions'>
): Layer {
  const map = style.swapPatterns?.[part]
  if (!map || !library) return { ...layer, patterns: [...layer.patterns] }

  const next: string[] = []
  for (const name of layer.patterns) {
    const replacements = map[name]
    const valid = replacements?.filter((candidate) => {
      const pattern = findPattern(library, candidate, sheet)
      return pattern?.part === part && pattern.bars.length <= maxBars
    })
    const chosen = valid && valid.length > 0 ? valid : [name]
    for (const pattern of chosen) {
      if (!next.includes(pattern)) next.push(pattern)
    }
  }
  return {
    ...layer,
    patterns: next.length > 0 ? next : [...layer.patterns],
  }
}

function resolveStyle(style: StyleName | StyleProfile): StyleProfile {
  if (typeof style !== 'string') return style
  const profile = STYLES[style]
  if (!profile) {
    throw new Error(
      `Unknown style "${style}". Expected one of: ${STYLE_NAMES.join(', ')}`
    )
  }
  return profile
}

/**
 * Re-interpret a song sheet in another style while preserving its structure, chord
 * progressions, and determinism. Pass `options.library` to also apply pattern
 * substitutions verified against the library.
 *
 * @example
 * ```ts
 * const calm = reinterpretSheet(pulseSheet, 'ambient', { library })
 * const heavy = reinterpretSheet(orbitSheet, 'darksynth', { library })
 * song.transitionTo(heavy)
 * ```
 */
export function reinterpretSheet(
  sheet: SongSheet,
  style: StyleName | StyleProfile,
  options?: ReinterpretOptions
): SongSheet {
  const profile = resolveStyle(style)
  const dropped = new Set<PatternPart>(
    options?.keepDrums ? [] : (profile.dropParts ?? [])
  )
  const scaledTempo = clamp(
    sheet.tempo * profile.tempo.scale,
    profile.tempo.min,
    profile.tempo.max
  )
  const tempo = Math.round(clamp(scaledTempo, TEMPO_MIN, TEMPO_MAX))
  const transpose = options?.transpose ?? profile.transpose ?? 0
  const name = options?.name ?? sanitizeName(`${sheet.name}-${profile.name}`)

  const sections: Section[] = sheet.sections.map((section) => {
    const moods = shiftMoods(section.moods, profile.moods)
    const energy =
      typeof moods.energy === 'number'
        ? moods.energy
        : (moods.energy.from + moods.energy.to) / 2
    const calmDrums = !options?.keepDrums ? profile.calmDrums : undefined
    const dropCalmDrums =
      calmDrums?.dropBelow !== undefined && energy < calmDrums.dropBelow
    const restrainDrums =
      calmDrums !== undefined &&
      !dropCalmDrums &&
      energy < calmDrums.belowEnergy

    const layers: Section['layers'] = {}
    for (const part of PATTERN_PARTS) {
      const layer = section.layers[part]
      if (!layer || dropped.has(part)) continue
      if (options?.preservePatterns) {
        layers[part] = layer
        continue
      }
      if (dropCalmDrums && (part === 'drums' || part === 'fill')) continue
      const library = options?.library
      if (restrainDrums && part === 'drums' && library) {
        const valid = calmDrums.patterns.filter(
          (candidate) => findPattern(library, candidate)?.part === 'drums'
        )
        if (valid.length > 0) {
          layers[part] = { ...layer, patterns: valid }
          continue
        }
      }
      layers[part] = swapLayerPatterns(
        part,
        layer,
        profile,
        options?.library,
        sheet.phrase,
        sheet
      )
    }
    return {
      ...section,
      layers,
      moods,
    }
  })

  return {
    ...sheet,
    name,
    style: profile.name,
    key: transposeKey(sheet.key, transpose),
    tempo,
    ...(options?.seed !== undefined ? { seed: options.seed } : {}),
    sections,
  }
}
