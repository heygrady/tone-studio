import type { FormName } from '../forms.js'
import type { Library, SongSheet } from '../types.js'

/** Meter & rhythmic subdivision specification (structurally compatible with `@heygrady/tone-midi`'s `MeterSpec`). */
export interface GenreMeterSpec {
  readonly numerator: number
  readonly denominator: number
  readonly stepsPerBar: number
  readonly beatsPerBar: number
  readonly accentSteps: readonly number[]
  readonly swingSubdivision: '8n' | '16n' | '8t'
}

/** Musical behavior classification for an open role in a `RoleGraph`. */
export type RoleBehavior =
  | 'percussion'
  | 'bass'
  | 'harmonic'
  | 'ostinato'
  | 'melodic'
  | 'fx'

/** Declarative specification for a single musical role inside a genre's `RoleGraph`. */
export interface RoleSpec {
  readonly id: string
  readonly behavior: RoleBehavior
  readonly range: readonly [low: number, high: number]
  readonly firstRoot?: number
  readonly polyphonic: boolean
  readonly monoLowEnd?: boolean
  readonly drySends?: boolean
  readonly duckBy?: string
  readonly interlock?: {
    readonly yieldTo?: readonly string[]
    readonly lockTo?: string
    readonly clearanceSemitones?: number
  }
}

/** Open map of role IDs (`'drums'`, `'bass'`, `'rhythm-guitar'`, `'organ'`, etc.) to `RoleSpec`s. */
export type RoleGraph = Readonly<Record<string, RoleSpec>>

/** Master bus dynamics, saturation, tonal warmth, and reverb return configuration. */
export interface MasterProfile {
  readonly ceilingDb: number
  readonly tapeDrive: number
  readonly warmthLowpassHz?: number | null
  readonly compressor?: {
    readonly thresholdDb: number
    readonly ratio: number
    readonly attackSec: number
    readonly releaseSec: number
  } | null
  readonly reverbHighpassHz: number
}

/** Stereo panning bounds and counter-panning policy for a role. */
export interface SpatialRule {
  readonly panRange: readonly [min: number, max: number]
  readonly counterPanTo?: string
}

/** Genre-level mixing, spatial staging, energy curves, and transition automation policy. */
export interface MixProfile {
  readonly id: string
  readonly master: MasterProfile
  readonly spatial: Readonly<Record<string, SpatialRule>>
  readonly energyCurves: Readonly<
    Record<string, readonly [at0: number, atMid: number, at1: number]>
  >
  readonly allowBuildHpfSweep: boolean
  readonly allowTransitionFx: boolean
  readonly defaultDuckerDepthDb: number
  readonly roomArchetypes: readonly string[]
}

/** Instrument profile & optional sampler cast pools per role. */
export interface InstrumentCast {
  readonly id: string
  readonly pools: Readonly<Record<string, readonly string[]>>
  readonly defaults: Readonly<Record<string, string>>
  readonly samplers?: Readonly<
    Record<
      string,
      { readonly baseUrl: string; readonly urls: Record<string, string> }
    >
  >
}

/** Genre-specific loudness, crest factor, stereo width, and spectral audit targets. */
export interface ReferenceTarget {
  readonly id: string
  readonly lufsMin: number
  readonly lufsMax: number
  readonly lufsSpreadMax: number
  readonly peakMax: number
  readonly crestMin: number
  readonly crestMax: number
  readonly widthMin: number
  readonly subMonoCorrMin?: number
  readonly dynamicArcMin: number
  readonly spectralTargets?: Readonly<{
    readonly lowDb: readonly [number, number]
    readonly highDb: readonly [number, number]
  }>
}

/** Default production toggles for composing a genre's sheets. */
export interface GenreProductionDefaults {
  readonly effects: boolean
  readonly breathe: boolean
  readonly interlock: boolean
  readonly timbreDna: number
}

/** Optional radio station metadata contributed by a `GenreManifest`. */
export interface DjStationSpec {
  readonly id: string
  readonly name: string
  readonly description: string
  readonly defaultStyle: string
  readonly rigIds: readonly string[]
}

/** Top-level Genre Pack v2 manifest decoupling genre rules from the core engine. */
export interface GenreManifest {
  readonly id: string
  readonly name: string
  readonly description: string
  readonly meter: GenreMeterSpec
  readonly roleGraph: RoleGraph
  readonly library: Library
  readonly sheets: readonly SongSheet[]
  readonly defaultStyle: string
  readonly forms: readonly FormName[]
  readonly mixProfile: MixProfile
  readonly cast: InstrumentCast
  readonly referenceTarget: ReferenceTarget
  readonly productionDefaults: GenreProductionDefaults
  readonly stations?: readonly DjStationSpec[]
}
