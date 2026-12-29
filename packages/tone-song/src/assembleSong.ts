import { Rng } from '@heygrady/tone-math'
import { buildArrangement, deriveCueSheet } from './arrangement.js'
import { STYLE_BLUEPRINTS, type StyleBlueprint } from './blueprints.js'
import {
  FORM_NAMES,
  type FormBlueprint,
  type FormName,
  FORMS,
  type HarmonyRole,
  pickFormForStyle,
} from './forms.js'
import { discoLibrary } from './genre/discoLibrary.js'
import { spaceProgLibrary } from './genre/spaceProgLibrary.js'
import { keyOf } from './harmony/key.js'
import { findPattern } from './makeLibrary.js'
import type { GenrePack } from './pack.js'
import {
  reinterpretSheet,
  STYLE_NAMES,
  type StyleName,
} from './reinterpretSheet.js'
import {
  type ChordBars,
  isPeakRole,
  type Layer,
  type Library,
  type PatternPart,
  type Progression,
  type Section,
  type SectionMoods,
  type Seed,
  type SongSheet,
} from './types.js'

/** Options controlling how `assembleSong` builds a new 64-bar song sheet. */
export interface AssembleOptions {
  /** Style identity guiding key, tempo, pattern families, and mood arc. Defaults to `'nightdrive'` (or `pack.defaultStyle`). */
  style?: StyleName
  /** Optional `GenrePack` supplying a custom `blueprint`, `forms`, and `defaultStyle`. */
  pack?: GenrePack
  /** Macro-form blueprint (`'progressive'`, `'verse-chorus'`, `'ambient-drift'`, `'driving-opener'`). */
  form?: FormName
  /** Optional variable-length arrangement target in bars (`32 | 48 | 64 | 80 | 96`). Used when `form` is omitted. */
  targetBars?: number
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

function isGenrePack(source: Library | GenrePack): source is GenrePack {
  return 'library' in source && 'sheets' in source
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
  const remaining = [...new Set(candidates)]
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
        return (
          p.role === 'slow' || name.startsWith('slow-') || name === 'hollow-1'
        )
      case 'period':
        return (
          p.role === 'period' ||
          (name.startsWith('period-') && harmony.length === 8)
        )
      case 'tension':
        return (
          p.role === 'borrow' ||
          name.startsWith('climb-') ||
          name.startsWith('borrow-') ||
          name === 'resolve-1' ||
          name === 'storm-1' ||
          name === 'lament-1'
        )
      case 'resolve':
        return (
          p.role === 'standard' ||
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
/**
 * Resolve the exact `FormName` that `assembleSong` will select for a given
 * style/pack/seed so callers like `assembleSongWithMotifs` know `form.phrase`
 * in a single pass without building a throwaway sheet.
 */
export function resolveSongForm(
  options: Pick<AssembleOptions, 'form'> | undefined,
  pack: GenrePack | undefined,
  style: StyleName,
  seed: Seed
): FormName {
  const seedText = sanitizeToken(String(seed))
  const rng = new Rng(`assemble/${style}/${seedText}`)
  const packForms = pack?.forms
  if (options?.form && FORM_NAMES.includes(options.form)) {
    return options.form
  }
  if (packForms && packForms.length > 0) {
    return (
      packForms[Math.floor(rng.next() * packForms.length)] ??
      packForms[0] ??
      pickFormForStyle(style, rng)
    )
  }
  return pickFormForStyle(style, rng)
}

/**
 * Merge a genre-specific dedicated library (`discoLibrary` / `spaceProgLibrary`)
 * into `baseLibrary` when assembling `'disco'` or `'space-prog'` against a generic
 * catalog such as `outrunPack.library`.
 */
export function resolveLibraryForStyle(
  baseLibrary: Library,
  style: StyleName
): Library {
  const extra =
    style === 'disco'
      ? discoLibrary
      : style === 'space-prog'
        ? spaceProgLibrary
        : undefined
  if (!extra) return baseLibrary
  return {
    patterns: { ...extra.patterns, ...baseLibrary.patterns },
    progressions: { ...extra.progressions, ...baseLibrary.progressions },
  }
}

export function assembleSong(
  source: Library | GenrePack,
  options: AssembleOptions | undefined,
  seed: Seed
): SongSheet {
  const rawLibrary: Library = isGenrePack(source) ? source.library : source
  const pack = options?.pack ?? (isGenrePack(source) ? source : undefined)
  const style: StyleName =
    options?.style && STYLE_NAMES.includes(options.style)
      ? options.style
      : (pack?.defaultStyle ?? 'nightdrive')
  const library: Library = resolveLibraryForStyle(rawLibrary, style)
  const blueprint: StyleBlueprint = pack?.blueprint ?? STYLE_BLUEPRINTS[style]
  const seedText = sanitizeToken(String(seed))
  const rng = new Rng(`assemble/${style}/${seedText}`)
  const preferred = new Set(options?.preferredPatterns ?? [])
  const avoided = new Set(options?.avoidPatterns ?? [])
  const packForms = pack?.forms
  const chosenFormName: FormName =
    options?.form && FORM_NAMES.includes(options.form)
      ? options.form
      : packForms && packForms.length > 0
        ? (packForms[Math.floor(rng.next() * packForms.length)] ??
          packForms[0] ??
          pickFormForStyle(style, rng))
        : pickFormForStyle(style, rng)
  const form: FormBlueprint =
    options?.targetBars !== undefined
      ? buildArrangement(style, options.targetBars, rng, {
          form: chosenFormName,
        })
      : FORMS[chosenFormName]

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
  const allDrumCandidates = availableFor(
    library,
    'drums',
    blueprint.drums,
    form.phrase
  )
  const isTightGroove = (name: string): boolean => {
    const pattern = findPattern(library, name)
    if (!pattern) return false
    return !pattern.bars.some((b) =>
      Object.entries(b).some(
        ([voice, row]) =>
          (voice === 'open' || voice === 'ride') && /[xXo]/.test(row)
      )
    )
  }
  const versePool = allDrumCandidates.filter(isTightGroove)
  const chorusPool = allDrumCandidates.filter((name) => !isTightGroove(name))
  const verseDrums = blueprint.hasDrums
    ? pickMany(
        rng,
        versePool.length > 0
          ? versePool
          : calmDrums.length > 0
            ? calmDrums
            : coreDrums,
        2,
        preferred,
        avoided
      )
    : []
  const chorusDrums = blueprint.hasDrums
    ? pickMany(
        rng,
        chorusPool.length > 0 ? chorusPool : coreDrums,
        3,
        preferred,
        avoided
      )
    : []
  const allFills = blueprint.hasDrums
    ? availableFor(library, 'fill', blueprint.fills, form.phrase)
    : []
  const fills = blueprint.hasDrums
    ? pickMany(rng, allFills, 6, preferred, avoided)
    : []
  const turnaroundFills = fills.filter((name) => {
    const p = findPattern(library, name)
    return p !== undefined && p.bars.length === 1
  })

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
  const allBassCandidates = availableFor(
    library,
    'bass',
    blueprint.bass,
    form.phrase
  )
  const isDrivingBass = (name: string): boolean => {
    const p = findPattern(library, name)
    if (!p) return false
    const totalHits = p.bars.reduce(
      (sum, b) => sum + ((b.notes ?? '').match(/[1-9]/g)?.length ?? 0),
      0
    )
    return totalHits / Math.max(1, p.bars.length) >= 6
  }
  const drivingBassPool = allBassCandidates.filter(isDrivingBass)
  const verseBassPool = allBassCandidates.filter((n) => !isDrivingBass(n))
  const bassTierRng = new Rng(`assemble-bass-tiers/${style}/${seedText}`)
  const chorusBass = pickMany(
    bassTierRng,
    drivingBassPool.length > 0 ? drivingBassPool : coreBass,
    3,
    preferred,
    avoided
  )
  const verseBass = pickMany(
    bassTierRng,
    verseBassPool.length > 0
      ? verseBassPool
      : introBass.length > 0
        ? introBass
        : coreBass,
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
  const allChordCandidates = availableFor(
    library,
    'chords',
    blueprint.chords,
    form.phrase
  )
  const isRhythmicChord = (name: string): boolean => {
    const p = findPattern(library, name)
    if (!p) return false
    const totalHits = p.bars.reduce(
      (sum, b) => sum + ((b.chord ?? '').match(/[xXo]/g)?.length ?? 0),
      0
    )
    return totalHits / Math.max(1, p.bars.length) >= 2
  }
  const chorusChordPool = allChordCandidates.filter(isRhythmicChord)
  const verseChordPool = allChordCandidates.filter((n) => !isRhythmicChord(n))
  const chordTierRng = new Rng(`assemble-chord-tiers/${style}/${seedText}`)
  const chorusChords = pickMany(
    chordTierRng,
    chorusChordPool.length > 0 ? chorusChordPool : coreChords,
    3,
    preferred,
    avoided
  )
  const verseChords = pickMany(
    chordTierRng,
    verseChordPool.length > 0
      ? verseChordPool
      : introChords.length > 0
        ? introChords
        : coreChords,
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
  const allArpCandidates = availableFor(
    library,
    'arp',
    blueprint.arp,
    form.phrase
  )
  const isDrivingArp = (name: string): boolean => {
    const p = findPattern(library, name)
    if (!p) return false
    const totalHits = p.bars.reduce(
      (sum, b) => sum + ((b.notes ?? '').match(/[1-9]/g)?.length ?? 0),
      0
    )
    return totalHits / Math.max(1, p.bars.length) >= 10
  }
  const chorusArpPool = allArpCandidates.filter(isDrivingArp)
  const verseArpPool = allArpCandidates.filter((n) => !isDrivingArp(n))
  const arpTierRng = new Rng(`assemble-arp-tiers/${style}/${seedText}`)
  const chorusArp = pickMany(
    arpTierRng,
    chorusArpPool.length > 0 ? chorusArpPool : coreArp,
    3,
    preferred,
    avoided
  )
  const verseArp = pickMany(
    arpTierRng,
    verseArpPool.length > 0
      ? verseArpPool
      : introArp.length > 0
        ? introArp
        : coreArp,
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

  const pushStyles = new Set<StyleName>([
    'outrun',
    'nightdrive',
    'starlight',
    'darksynth',
  ])
  const tensionBase =
    style === 'darksynth' ? 0.6 : style === 'ambient' ? 0.35 : 0.45
  const usedProgs = new Set<string>()
  const sections: Section[] = form.sections.map((spec) => {
    const harmony = pickProgressionForRole(
      rng,
      library,
      spec.modeShift ?? parsedKey.mode,
      spec.bars,
      spec.harmonyRole,
      usedProgs
    )
    const harmonicPush =
      isPeakRole(spec.role) && pushStyles.has(style) && rng.next() < 0.45
    const drumEnd = spec.drumBreathBars
      ? Math.max(2, spec.bars - spec.drumBreathBars)
      : undefined
    const drumPool =
      spec.drums === 'chorus'
        ? chorusDrums
        : spec.drums === 'verse'
          ? verseDrums
          : spec.drums === 'build' || spec.drums === 'core'
            ? coreDrums
            : spec.drums === 'calm'
              ? calmDrums
              : []
    const fillPool =
      spec.fill === 'full'
        ? fills
        : spec.fill === 'break'
          ? turnaroundFills.length > 0
            ? turnaroundFills.slice(0, 3)
            : fills.slice(0, 3)
          : spec.fill === 'intro'
            ? fills.slice(0, 2)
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

    const isBassSolo = spec.moment === 'bass-solo'
    const isDrumBreak = spec.moment === 'drum-break'
    const bassSoloPatterns = [
      'bass-solo-octave-1',
      'bass-solo-acid-1',
      'bass-solo-funk-1',
      'bass-solo-dark-1',
    ].filter((patternName) => library.patterns[patternName]?.part === 'bass')

    return {
      name: spec.name,
      role: spec.role,
      ...(spec.moment !== undefined ? { moment: spec.moment } : {}),
      ...(harmonicPush ? { harmonicPush: true } : {}),
      ...(spec.preDropRoll ? { preDropRoll: true } : {}),
      ...(spec.keyShift !== undefined ? { keyShift: spec.keyShift } : {}),
      ...(spec.modeShift !== undefined ? { modeShift: spec.modeShift } : {}),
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
        bass: isDrumBreak
          ? undefined
          : layerOf(
              isBassSolo && bassSoloPatterns.length > 0
                ? bassSoloPatterns
                : spec.bass === 'chorus'
                  ? chorusBass
                  : spec.bass === 'verse'
                    ? verseBass
                    : spec.bass === 'core'
                      ? coreBass
                      : introBass,
              bassRange
            ),
        chords:
          isBassSolo || isDrumBreak
            ? undefined
            : layerOf(
                spec.chords === 'chorus'
                  ? chorusChords
                  : spec.chords === 'verse'
                    ? verseChords
                    : spec.chords === 'core'
                      ? coreChords
                      : introChords
              ),
        arp: isDrumBreak
          ? undefined
          : layerOf(
              spec.arp === 'chorus'
                ? chorusArp
                : spec.arp === 'verse'
                  ? verseArp
                  : spec.arp === 'core'
                    ? coreArp
                    : introArp,
              arpRange
            ),
        lead: isBassSolo || isDrumBreak ? undefined : layerOf(leadPatterns),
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

  // Apply style mood/envelope shaping without overwriting chosen key/tempo or
  // clobbering curated verse/chorus tier picks and producer moments.
  const shaped = reinterpretSheet(assembled, style, {
    library,
    name,
    transpose: 0,
    seed: seedText,
    preservePatterns: true,
  })
  // Attach any genre-specific patterns/progressions (from disco/space-prog or
  // missing from `rawLibrary`) so the returned sheet is always self-contained
  // across multi-genre DJ playlists played against any pack.
  const genreExtra =
    style === 'disco'
      ? discoLibrary
      : style === 'space-prog'
        ? spaceProgLibrary
        : undefined
  const extraPatterns: Record<string, (typeof library.patterns)[string]> = {}
  const extraProgs: Record<string, Progression> = {}
  for (const section of shaped.sections) {
    if (
      typeof section.harmony === 'string' &&
      (!rawLibrary.progressions[section.harmony] ||
        genreExtra?.progressions[section.harmony]) &&
      library.progressions[section.harmony]
    ) {
      const prog = library.progressions[section.harmony]
      if (prog) extraProgs[section.harmony] = prog
    }
    for (const layer of Object.values(section.layers)) {
      for (const pName of layer?.patterns ?? []) {
        if (
          (!rawLibrary.patterns[pName] || genreExtra?.patterns[pName]) &&
          library.patterns[pName]
        ) {
          const pat = library.patterns[pName]
          if (pat) extraPatterns[pName] = pat
        }
      }
    }
  }
  const hasExtraPatterns = Object.keys(extraPatterns).length > 0
  const hasExtraProgs = Object.keys(extraProgs).length > 0
  const finalSheet: SongSheet = {
    ...shaped,
    tempo,
    ...(hasExtraPatterns
      ? { patterns: { ...shaped.patterns, ...extraPatterns } }
      : {}),
    ...(hasExtraProgs
      ? { progressions: { ...shaped.progressions, ...extraProgs } }
      : {}),
    cueSheet: deriveCueSheet(shaped),
  }
  return finalSheet
}
