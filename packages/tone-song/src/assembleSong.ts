import { Rng } from '@heygrady/tone-math'
import {
  FORM_NAMES,
  type FormName,
  FORMS,
  type HarmonyRole,
  pickFormForStyle,
} from './forms.js'
import { keyOf } from './harmony/key.js'
import { findPattern } from './makeLibrary.js'
import {
  reinterpretSheet,
  STYLE_NAMES,
  type StyleName,
} from './reinterpretSheet.js'
import type {
  ChordBars,
  Layer,
  Library,
  PatternPart,
  Progression,
  Section,
  SectionMoods,
  Seed,
  SongSheet,
} from './types.js'

/** Options controlling how `assembleSong` builds a new 64-bar song sheet. */
export interface AssembleOptions {
  /** Style identity guiding key, tempo, pattern families, and mood arc. Defaults to `'nightdrive'`. */
  style?: StyleName
  /** Macro-form blueprint (`'progressive'`, `'verse-chorus'`, `'ambient-drift'`, `'driving-opener'`). */
  form?: FormName
  /** Override the sheet name (`[a-z0-9-]+`). Defaults to `gen-<style>-<seed>`. */
  name?: string
  /** Override the key, such as `'A minor'` or `'D dorian'`. */
  key?: string
  /** Override tempo in BPM (clamped to `[40, 220]`). */
  tempo?: number
  /** Patterns to boost in selection (for example, from positively reviewed tracks). */
  preferredPatterns?: readonly string[]
  /** Patterns to avoid when alternatives exist (for example, from skipped tracks). */
  avoidPatterns?: readonly string[]
}

interface StyleBlueprint {
  keys: readonly string[]
  tempo: readonly [number, number]
  drums: readonly string[]
  calmDrums: readonly string[]
  fills: readonly string[]
  bass: readonly string[]
  introBass: readonly string[]
  chords: readonly string[]
  introChords: readonly string[]
  arp: readonly string[]
  introArp: readonly string[]
  leads: readonly string[]
  hasDrums: boolean
}

const BLUEPRINTS: Record<StyleName, StyleBlueprint> = {
  nightdrive: {
    keys: ['A minor', 'D minor', 'F minor', 'G minor', 'C minor', 'E minor'],
    tempo: [94, 106],
    drums: ['drive-1', 'cruise-1', 'drive-2', 'pulse-drums-1'],
    calmDrums: ['half-1', 'soft-1', 'pulse-drums-1'],
    fills: ['toms-1', 'lift-1', 'thunder-1', 'whisper-1', 'gap-1'],
    bass: ['roll-1', 'glide-1', 'octaves-1', 'bounce-1', 'climb-1'],
    introBass: ['pedal-turn-1', 'sub-pulse-1', 'drone-1'],
    chords: ['hold-1', 'swell-1', 'anthem-1', 'push-1'],
    introChords: ['swell-1', 'solemn-1', 'hold-1'],
    arp: ['motor-1', 'orbit-arp-1', 'wave-1', 'spiral-1', 'gleam-1'],
    introArp: ['wave-1', 'orbit-arp-1', 'drift-arp-1', 'rain-1'],
    leads: [
      'skyline-lead-1',
      'soar-lead-1',
      'requiem-1',
      'rain-hook-1',
      'starway-lead-1',
    ],
    hasDrums: true,
  },
  grid: {
    keys: ['C minor', 'G minor', 'A minor', 'D minor', 'D dorian'],
    tempo: [94, 114],
    drums: ['pulse-drums-1', 'taiko-1', 'drive-2', 'soar-1'],
    calmDrums: ['taiko-1', 'pulse-drums-1', 'half-1'],
    fills: ['thunder-1', 'build-1', 'lift-1', 'cascade-1'],
    bass: ['sub-pulse-1', 'roll-1', 'gallop-1', 'climb-1'],
    introBass: ['sub-pulse-1', 'pedal-turn-1', 'drone-1'],
    chords: ['solemn-1', 'anthem-1', 'hold-1', 'swell-1'],
    introChords: ['solemn-1', 'swell-1'],
    arp: ['motor-1', 'spiral-1', 'dart-1', 'gleam-1'],
    introArp: ['motor-1', 'spiral-1', 'drift-arp-1'],
    leads: ['fanfare-1', 'soar-lead-1', 'requiem-1', 'apex-1', 'strike-1'],
    hasDrums: true,
  },
  outrun: {
    keys: ['A minor', 'E minor', 'D minor', 'C major', 'F lydian'],
    tempo: [100, 118],
    drums: ['drive-1', 'drive-2', 'cruise-1', 'soar-1'],
    calmDrums: ['half-1', 'walk-1', 'toms-groove-1'],
    fills: ['toms-1', 'snares-1', 'lift-1', 'gap-1', 'cascade-1'],
    bass: ['roll-1', 'octaves-1', 'gallop-1', 'climb-1', 'bounce-1'],
    introBass: ['glide-1', 'pedal-turn-1', 'breathe-1'],
    chords: ['hold-1', 'push-1', 'pulse-1', 'anthem-1', 'clave-1'],
    introChords: ['hold-1', 'swell-1', 'breathe-chords-1'],
    arp: ['rise-1', 'orbit-arp-1', 'wave-1', 'pendulum-1', 'gleam-1'],
    introArp: ['wave-1', 'orbit-arp-1', 'spark-1'],
    leads: [
      'starway-lead-1',
      'skyline-lead-1',
      'soar-lead-1',
      'apex-1',
      'hook-1',
    ],
    hasDrums: true,
  },
  ambient: {
    keys: ['A minor', 'G minor', 'D dorian', 'F lydian', 'C major'],
    tempo: [70, 86],
    drums: [],
    calmDrums: [],
    fills: [],
    bass: ['drone-1', 'breathe-1', 'pedal-turn-1'],
    introBass: ['drone-1', 'pedal-turn-1'],
    chords: ['swell-1', 'halo-1', 'solemn-1'],
    introChords: ['halo-1', 'solemn-1', 'swell-1'],
    arp: ['rain-1', 'drift-arp-1', 'wave-1'],
    introArp: ['rain-1', 'drift-arp-1'],
    leads: ['sigh-1', 'echo-1', 'requiem-1', 'rain-hook-1'],
    hasDrums: false,
  },
  dreamwave: {
    keys: ['D dorian', 'A minor', 'D minor', 'C major', 'F lydian'],
    tempo: [84, 98],
    drums: ['half-1', 'walk-1', 'soft-1'],
    calmDrums: ['soft-1', 'half-1'],
    fills: ['whisper-1', 'bell-1', 'toms-1'],
    bass: ['glide-1', 'breathe-1', 'step-1', 'pedal-turn-1'],
    introBass: ['drone-1', 'pedal-turn-1'],
    chords: ['swell-1', 'breathe-chords-1', 'hold-1', 'solemn-1'],
    introChords: ['swell-1', 'halo-1', 'solemn-1'],
    arp: ['wave-1', 'drift-arp-1', 'orbit-arp-1', 'rain-1'],
    introArp: ['rain-1', 'drift-arp-1'],
    leads: ['rain-hook-1', 'requiem-1', 'horizon-lead-1', 'echo-1', 'sigh-1'],
    hasDrums: true,
  },
  darksynth: {
    keys: ['E minor', 'C minor', 'G minor', 'F minor', 'D minor'],
    tempo: [110, 128],
    drums: ['rush-1', 'break-1', 'toms-groove-1', 'drive-2'],
    calmDrums: ['toms-groove-1', 'pulse-drums-1'],
    fills: ['stutter-1', 'cascade-1', 'build-1', 'thunder-1', 'gap-1'],
    bass: ['stab-1', 'gallop-1', 'roll-1', 'climb-1'],
    introBass: ['stab-1', 'sub-pulse-1', 'pedal-turn-1'],
    chords: ['chop-1', 'clave-1', 'push-1', 'anthem-1'],
    introChords: ['push-1', 'solemn-1', 'hold-1'],
    arp: ['dart-1', 'fall-1', 'spiral-1', 'motor-1'],
    introArp: ['fall-1', 'motor-1'],
    leads: ['strike-1', 'stride-1', 'apex-1', 'soar-lead-1'],
    hasDrums: true,
  },
  starlight: {
    keys: ['C major', 'D major', 'F lydian'],
    tempo: [104, 120],
    drums: ['soar-1', 'cruise-1', 'walk-1'],
    calmDrums: ['walk-1', 'taiko-1', 'half-1'],
    fills: ['bell-1', 'lift-1', 'thunder-1', 'build-1'],
    bass: ['bounce-1', 'octaves-1', 'climb-1', 'step-1'],
    introBass: ['pedal-turn-1', 'sub-pulse-1', 'breathe-1'],
    chords: ['anthem-1', 'breathe-chords-1', 'push-1', 'solemn-1'],
    introChords: ['swell-1', 'breathe-chords-1', 'solemn-1'],
    arp: ['gleam-1', 'orbit-arp-1', 'spiral-1', 'rise-1'],
    introArp: ['gleam-1', 'drift-arp-1'],
    leads: ['starway-lead-1', 'beacon-1', 'fanfare-1', 'apex-1', 'soar-lead-1'],
    hasDrums: true,
  },
}

function sanitizeToken(text: string): string {
  const clean = text
    .toLowerCase()
    .replaceAll(/[^a-z0-9-]+/g, '-')
    .replaceAll(/^-+|-+$/g, '')
  return clean || 'song'
}

function pickWeighted(
  rng: Rng,
  candidates: readonly string[],
  preferred: ReadonlySet<string>,
  avoided: ReadonlySet<string>
): string | undefined {
  if (candidates.length === 0) return
  const allowed = candidates.filter((name) => !avoided.has(name))
  const pool = allowed.length > 0 ? allowed : candidates
  const weights = pool.map((name) => (preferred.has(name) ? 3.5 : 1))
  const total = weights.reduce((sum, w) => sum + w, 0)
  let roll = rng.next() * total
  for (const [index, name] of pool.entries()) {
    roll -= weights[index] ?? 1
    if (roll <= 0) return name
  }
  return pool[0]
}

function pickMany(
  rng: Rng,
  candidates: readonly string[],
  count: number,
  preferred: ReadonlySet<string>,
  avoided: ReadonlySet<string>
): string[] {
  const remaining = [...candidates]
  const picked: string[] = []
  const target = Math.min(count, remaining.length)
  for (let i = 0; i < target; i++) {
    const choice = pickWeighted(rng, remaining, preferred, avoided)
    if (!choice) break
    picked.push(choice)
    const index = remaining.indexOf(choice)
    if (index !== -1) remaining.splice(index, 1)
  }
  return picked
}

function availableFor(
  library: Library,
  part: PatternPart,
  preferredPool: readonly string[],
  maxBars: number
): string[] {
  const fits = (name: string): boolean => {
    const pattern = findPattern(library, name)
    return pattern?.part === part && pattern.bars.length <= maxBars
  }
  const matching = preferredPool.filter(fits)
  if (matching.length > 0) return matching
  const anyFitting = Object.values(library.patterns)
    .filter(
      (pattern) => pattern.part === part && pattern.bars.length <= maxBars
    )
    .map((pattern) => pattern.name)
  if (anyFitting.length > 0) return anyFitting
  return Object.values(library.patterns)
    .filter((pattern) => pattern.part === part)
    .map((pattern) => pattern.name)
}

function layerOf(
  patterns: readonly string[],
  bars?: { from: number; to: number }
): Layer | undefined {
  if (patterns.length === 0) return
  return bars ? { patterns: [...patterns], bars } : { patterns: [...patterns] }
}

function pickProgressionForRole(
  rng: Rng,
  library: Library,
  mode: string,
  sectionBars: number,
  role: HarmonyRole,
  used: Set<string>
): string | ChordBars {
  const fits = Object.values(library.progressions).filter(
    (p) => p.mode === mode && sectionBars % p.harmony.length === 0
  )
  if (fits.length === 0) return fallbackHarmony(mode)

  const matchesRole = (p: Progression): boolean => {
    const { name, harmony } = p
    switch (role) {
      case 'slow':
        return name.startsWith('slow-') || name === 'hollow-1'
      case 'period':
        return name.startsWith('period-') && harmony.length === 8
      case 'tension':
        return (
          name.startsWith('climb-') ||
          name.startsWith('borrow-') ||
          name === 'resolve-1' ||
          name === 'storm-1' ||
          name === 'lament-1'
        )
      case 'resolve':
        return (
          name === 'dusk-1' ||
          name === 'dawn-1' ||
          name === 'horizon-1' ||
          name.startsWith('slow-') ||
          name === 'drift-dor-1' ||
          name === 'prism-1'
        )
      default:
        return false
    }
  }

  const preferred = fits.filter(matchesRole)
  const freshPreferred = preferred.filter((p) => !used.has(p.name))
  const pool =
    freshPreferred.length > 0
      ? freshPreferred
      : preferred.length > 0
        ? preferred
        : fits
  const picked = pool[Math.floor(rng.next() * pool.length)] ?? pool[0]
  if (!picked) return fallbackHarmony(mode)
  used.add(picked.name)
  return picked.name
}

function fallbackHarmony(mode: string): ChordBars {
  return mode === 'minor' || mode === 'dorian' || mode === 'phrygian'
    ? [['i'], ['VI'], ['III'], ['VII']]
    : [['I'], ['V'], ['vi'], ['IV']]
}

/**
 * Assemble a complete, coherent 64-bar `SongSheet` deterministically from a seed
 * using one of four declarative macro-form blueprints (`progressive`,
 * `verse-chorus`, `ambient-drift`, `driving-opener`).
 *
 * Pairs a cohesive groove family with primary Motif A + answering Motif B lead
 * hooks, 8-bar antecedent/consequent cadence periods, varying harmonic rhythm,
 * 2-bar pre-drop drum breaths, and seamless mood continuity into the loop section.
 *
 * Pass `preferredPatterns` and `avoidPatterns` to steer generation using feedback
 * from the Music Review & Label Mining workflow.
 */
export function assembleSong(
  library: Library,
  options: AssembleOptions | undefined,
  seed: Seed
): SongSheet {
  const style: StyleName =
    options?.style && STYLE_NAMES.includes(options.style)
      ? options.style
      : 'nightdrive'
  const blueprint = BLUEPRINTS[style]
  const seedText = sanitizeToken(String(seed))
  const rng = new Rng(`assemble/${style}/${seedText}`)
  const preferred = new Set(options?.preferredPatterns ?? [])
  const avoided = new Set(options?.avoidPatterns ?? [])
  const formName: FormName =
    options?.form && FORM_NAMES.includes(options.form)
      ? options.form
      : pickFormForStyle(style, rng)
  const form = FORMS[formName]

  const pickedKey =
    options?.key ??
    blueprint.keys[Math.floor(rng.next() * blueprint.keys.length)] ??
    'A minor'
  const parsedKey = keyOf({ key: pickedKey })
  const [minBpm, maxBpm] = blueprint.tempo
  const tempo = Math.min(
    220,
    Math.max(
      40,
      Math.round(
        options?.tempo ?? minBpm + rng.next() * Math.max(0, maxBpm - minBpm)
      )
    )
  )

  const name = options?.name
    ? sanitizeToken(options.name)
    : sanitizeToken(`gen-${style}-${seedText}`)

  const coreDrums = blueprint.hasDrums
    ? pickMany(
        rng,
        availableFor(library, 'drums', blueprint.drums, form.phrase),
        3,
        preferred,
        avoided
      )
    : []
  const calmDrums = blueprint.hasDrums
    ? pickMany(
        rng,
        availableFor(library, 'drums', blueprint.calmDrums, form.phrase),
        2,
        preferred,
        avoided
      )
    : []
  const fills = blueprint.hasDrums
    ? pickMany(
        rng,
        availableFor(library, 'fill', blueprint.fills, form.phrase),
        3,
        preferred,
        avoided
      )
    : []

  const coreBass = pickMany(
    rng,
    availableFor(library, 'bass', blueprint.bass, form.phrase),
    3,
    preferred,
    avoided
  )
  const introBass = pickMany(
    rng,
    availableFor(library, 'bass', blueprint.introBass, form.phrase),
    2,
    preferred,
    avoided
  )
  const coreChords = pickMany(
    rng,
    availableFor(library, 'chords', blueprint.chords, form.phrase),
    3,
    preferred,
    avoided
  )
  const introChords = pickMany(
    rng,
    availableFor(library, 'chords', blueprint.introChords, form.phrase),
    2,
    preferred,
    avoided
  )
  const coreArp = pickMany(
    rng,
    availableFor(library, 'arp', blueprint.arp, form.phrase),
    3,
    preferred,
    avoided
  )
  const introArp = pickMany(
    rng,
    availableFor(library, 'arp', blueprint.introArp, form.phrase),
    2,
    preferred,
    avoided
  )

  const leadPool = availableFor(library, 'lead', blueprint.leads, form.phrase)
  const motifs = pickMany(rng, leadPool, 2, preferred, avoided)
  const motifA = motifs[0] ? [motifs[0]] : []
  const motifB = motifs[1] ? [motifs[1]] : motifA
  const peakLeads = motifs.length >= 2 ? motifs : motifA

  const buildLayers = (
    spec: Partial<Record<PatternPart, Layer | undefined>>
  ): Section['layers'] => {
    const out: Section['layers'] = {}
    for (const [part, layer] of Object.entries(spec) as [
      PatternPart,
      Layer | undefined,
    ][]) {
      if (layer) out[part] = layer
    }
    return out
  }

  const tensionBase =
    style === 'darksynth' ? 0.6 : style === 'ambient' ? 0.35 : 0.45
  const usedProgs = new Set<string>()
  const sections: Section[] = form.sections.map((spec) => {
    const harmony = pickProgressionForRole(
      rng,
      library,
      parsedKey.mode,
      spec.bars,
      spec.harmonyRole,
      usedProgs
    )
    const drumEnd = spec.drumBreathBars
      ? Math.max(2, spec.bars - spec.drumBreathBars)
      : undefined
    const drumPool =
      spec.drums === 'core' ? coreDrums : spec.drums === 'calm' ? calmDrums : []
    const fillPool =
      spec.fill === 'full'
        ? fills
        : spec.fill === 'break'
          ? fills.slice(0, 2)
          : spec.fill === 'intro'
            ? fills.slice(0, 1)
            : []
    const bassRange =
      spec.bass === 'intro-late'
        ? { from: Math.floor(spec.bars / 2), to: spec.bars }
        : undefined
    const arpRange =
      spec.arp === 'intro-outro'
        ? { from: 0, to: Math.max(2, spec.bars - 2) }
        : undefined
    const leadPatterns =
      spec.lead === 'a'
        ? motifA
        : spec.lead === 'b'
          ? motifB
          : spec.lead === 'ab'
            ? peakLeads
            : []

    const moods: SectionMoods = {
      energy: { from: spec.moods.energy[0], to: spec.moods.energy[1] },
      density: { from: spec.moods.density[0], to: spec.moods.density[1] },
      tension: Math.min(0.95, tensionBase + spec.moods.tensionDelta),
      brightness: {
        from: spec.moods.brightness[0],
        to: spec.moods.brightness[1],
      },
      space: { from: spec.moods.space[0], to: spec.moods.space[1] },
      variation: spec.moods.variation,
    }

    return {
      name: spec.name,
      bars: spec.bars,
      harmony,
      layers: buildLayers({
        drums: layerOf(
          drumPool,
          drumEnd !== undefined && drumEnd < spec.bars
            ? { from: 0, to: drumEnd }
            : undefined
        ),
        fill: layerOf(fillPool),
        bass: layerOf(spec.bass === 'core' ? coreBass : introBass, bassRange),
        chords: layerOf(spec.chords === 'core' ? coreChords : introChords),
        arp: layerOf(spec.arp === 'core' ? coreArp : introArp, arpRange),
        lead: layerOf(leadPatterns),
      }),
      moods,
    }
  })

  const assembled: SongSheet = {
    kind: 'sheet',
    name,
    style,
    key: `${parsedKey.tonic} ${parsedKey.mode}`,
    tempo,
    seed: seedText,
    phrase: form.phrase,
    loop: form.loop,
    note: `Assembled ${style} sheet in ${form.name} form with motif A/B arc.`,
    sections,
  }

  // Apply style mood/envelope shaping without overwriting explicitly chosen key/tempo.
  return reinterpretSheet(assembled, style, {
    library,
    name,
    transpose: 0,
    seed: seedText,
  })
}
