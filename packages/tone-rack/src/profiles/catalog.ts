import {
  DRUM_MACHINES,
  type DrumMachineName,
  type SynthName,
} from './registry.js'

/** Musical part roles in the studio band. */
export type InstrumentPartRole = 'drums' | 'bass' | 'chords' | 'arp' | 'lead'
/** Melodic/harmonic synth part roles. */
export type SynthPartRole = Exclude<InstrumentPartRole, 'drums'>
/** Target Rust/WASM synth core for a studio synth profile. */
export type WasmCoreHint =
  | 'va-supersaw'
  | 'fm-dx'
  | 'wavetable'
  | 'mono-bass'
  | 'mono-lead'
  | 'plucked-string'
  | 'drawbar-organ'

/** Single-source-of-truth metadata descriptor for a studio synth profile. */
export interface InstrumentDescriptor {
  readonly name: SynthName
  readonly role: SynthPartRole
  readonly castPools: readonly SynthPartRole[]
  readonly wasmCore: WasmCoreHint
  /** Optional genre tags restricting default synthwave `CAST_POOLS` rotation. */
  readonly genres?: readonly string[]
}

/**
 * Unified instrument catalog mapping every studio synth profile to its primary
 * role, compatible cast rotation pool(s), and Rust/WASM synthesis core.
 */
export const INSTRUMENT_CATALOG: Readonly<
  Record<SynthName, InstrumentDescriptor>
> = {
  'fm-bass': {
    name: 'fm-bass',
    role: 'bass',
    castPools: ['bass'],
    wasmCore: 'fm-dx',
  },
  'moog-bass': {
    name: 'moog-bass',
    role: 'bass',
    castPools: ['bass'],
    wasmCore: 'mono-bass',
  },
  'sh101-bass': {
    name: 'sh101-bass',
    role: 'bass',
    castPools: ['bass'],
    wasmCore: 'mono-bass',
  },
  'rolling-saw': {
    name: 'rolling-saw',
    role: 'bass',
    castPools: ['bass'],
    wasmCore: 'mono-bass',
  },
  'sub-drone': {
    name: 'sub-drone',
    role: 'bass',
    castPools: ['bass'],
    wasmCore: 'mono-bass',
  },
  'slap-bass': {
    name: 'slap-bass',
    role: 'bass',
    castPools: ['bass'],
    wasmCore: 'fm-dx',
  },
  'acid-303': {
    name: 'acid-303',
    role: 'bass',
    castPools: ['bass'],
    wasmCore: 'mono-bass',
  },
  'reese-dark': {
    name: 'reese-dark',
    role: 'bass',
    castPools: ['bass'],
    wasmCore: 'mono-bass',
  },
  'cinema-strings': {
    name: 'cinema-strings',
    role: 'chords',
    castPools: ['chords'],
    wasmCore: 'va-supersaw',
  },
  'hybrid-strings': {
    name: 'hybrid-strings',
    role: 'chords',
    castPools: ['chords'],
    wasmCore: 'va-supersaw',
  },
  'warm-pad': {
    name: 'warm-pad',
    role: 'chords',
    castPools: ['chords'],
    wasmCore: 'va-supersaw',
  },
  'juno-poly': {
    name: 'juno-poly',
    role: 'chords',
    castPools: ['chords'],
    wasmCore: 'va-supersaw',
  },
  'prophet-brass': {
    name: 'prophet-brass',
    role: 'chords',
    castPools: ['chords'],
    wasmCore: 'va-supersaw',
  },
  'dx7-ep': {
    name: 'dx7-ep',
    role: 'chords',
    castPools: ['chords'],
    wasmCore: 'fm-dx',
  },
  'glass-pad': {
    name: 'glass-pad',
    role: 'chords',
    castPools: ['chords'],
    wasmCore: 'wavetable',
  },
  'modular-arp': {
    name: 'modular-arp',
    role: 'arp',
    castPools: ['arp'],
    wasmCore: 'wavetable',
  },
  'glass-pluck': {
    name: 'glass-pluck',
    role: 'arp',
    castPools: ['arp'],
    wasmCore: 'fm-dx',
  },
  'dream-bell': {
    name: 'dream-bell',
    role: 'lead',
    castPools: ['arp', 'lead'],
    wasmCore: 'fm-dx',
  },
  'trance-pluck': {
    name: 'trance-pluck',
    role: 'arp',
    castPools: ['arp'],
    wasmCore: 'va-supersaw',
  },
  'fm-marimba': {
    name: 'fm-marimba',
    role: 'arp',
    castPools: ['arp'],
    wasmCore: 'fm-dx',
  },
  'chip-pulse': {
    name: 'chip-pulse',
    role: 'arp',
    castPools: ['arp'],
    wasmCore: 'wavetable',
  },
  'analog-harp': {
    name: 'analog-harp',
    role: 'arp',
    castPools: ['arp'],
    wasmCore: 'wavetable',
  },
  'neon-lead': {
    name: 'neon-lead',
    role: 'lead',
    castPools: ['lead'],
    wasmCore: 'mono-lead',
  },
  'sync-scream': {
    name: 'sync-scream',
    role: 'lead',
    castPools: ['lead'],
    wasmCore: 'mono-lead',
  },
  'analog-brass': {
    name: 'analog-brass',
    role: 'lead',
    castPools: ['lead'],
    wasmCore: 'va-supersaw',
  },
  'cs80-sweep': {
    name: 'cs80-sweep',
    role: 'lead',
    castPools: ['lead'],
    wasmCore: 'va-supersaw',
  },
  'fm-glass-lead': {
    name: 'fm-glass-lead',
    role: 'lead',
    castPools: ['lead'],
    wasmCore: 'fm-dx',
  },
  'pwm-flute': {
    name: 'pwm-flute',
    role: 'lead',
    castPools: ['lead'],
    wasmCore: 'mono-lead',
  },
  'formant-vox': {
    name: 'formant-vox',
    role: 'lead',
    castPools: ['lead'],
    wasmCore: 'wavetable',
  },
  'funk-strat': {
    name: 'funk-strat',
    role: 'chords',
    castPools: ['chords', 'arp'],
    wasmCore: 'plucked-string',
    genres: ['disco'],
  },
  'gilmour-lead': {
    name: 'gilmour-lead',
    role: 'lead',
    castPools: ['lead'],
    wasmCore: 'plucked-string',
    genres: ['space-prog'],
  },
  'pink-arp-guitar': {
    name: 'pink-arp-guitar',
    role: 'arp',
    castPools: ['arp', 'chords'],
    wasmCore: 'plucked-string',
    genres: ['space-prog'],
  },
  'funk-clav': {
    name: 'funk-clav',
    role: 'chords',
    castPools: ['chords', 'arp'],
    wasmCore: 'plucked-string',
    genres: ['disco'],
  },
  'electric-sitar': {
    name: 'electric-sitar',
    role: 'lead',
    castPools: ['lead', 'arp'],
    wasmCore: 'plucked-string',
    genres: ['space-prog'],
  },
  'nylon-pluck': {
    name: 'nylon-pluck',
    role: 'arp',
    castPools: ['arp', 'chords'],
    wasmCore: 'plucked-string',
    genres: ['disco', 'space-prog'],
  },
  'hammond-b3': {
    name: 'hammond-b3',
    role: 'chords',
    castPools: ['chords'],
    wasmCore: 'drawbar-organ',
    genres: ['space-prog', 'disco'],
  },
  'farfisa-prog': {
    name: 'farfisa-prog',
    role: 'chords',
    castPools: ['chords', 'lead'],
    wasmCore: 'drawbar-organ',
    genres: ['space-prog'],
  },
  'disco-organ': {
    name: 'disco-organ',
    role: 'chords',
    castPools: ['chords'],
    wasmCore: 'drawbar-organ',
    genres: ['disco'],
  },
  'rhodes-suitcase': {
    name: 'rhodes-suitcase',
    role: 'chords',
    castPools: ['chords'],
    wasmCore: 'fm-dx',
    genres: ['disco', 'space-prog'],
  },
}

const poolForRole = (role: SynthPartRole): readonly SynthName[] =>
  (Object.values(INSTRUMENT_CATALOG) as readonly InstrumentDescriptor[])
    .filter(
      (entry) =>
        entry.castPools.includes(role) &&
        (entry.genres === undefined || entry.genres.includes('synthwave'))
    )
    .map((entry) => entry.name)

/**
 * Single-source-of-truth compatible cast pools derived directly from
 * `DRUM_MACHINES` and `INSTRUMENT_CATALOG`.
 */
export const CAST_POOLS = {
  drums: Object.keys(DRUM_MACHINES) as readonly DrumMachineName[],
  bass: poolForRole('bass'),
  chords: poolForRole('chords'),
  arp: poolForRole('arp'),
  lead: poolForRole('lead'),
} as const
