/**
 * What the instruments sound like, as plain data. This entry does not load
 * Tone.js, so a list or a check can use it.
 *
 * @packageDocumentation
 */

import { DRUM_NOTES } from '@heygrady/tone-midi'
import { acid303 } from './acid303.js'
import { analogBrass } from './analogBrass.js'
import { analogHarp } from './analogHarp.js'
import { chipPulse } from './chipPulse.js'
import { cinemaDrums } from './cinemaDrums.js'
import { cinemaStrings } from './cinemaStrings.js'
import { cs80Sweep } from './cs80Sweep.js'
import { dreamBell } from './dreamBell.js'
import { dx7Ep } from './dx7Ep.js'
import { fmBass } from './fmBass.js'
import { fmGlassLead } from './fmGlassLead.js'
import { fmMarimba } from './fmMarimba.js'
import { formantVox } from './formantVox.js'
import { gated80s } from './gated80s.js'
import { glassPad } from './glassPad.js'
import { glassPluck } from './glassPluck.js'
import { hybridStrings } from './hybridStrings.js'
import { industrialForge } from './industrialForge.js'
import { junoPoly } from './junoPoly.js'
import { linndrum } from './linndrum.js'
import { modularArp } from './modularArp.js'
import { moogBass } from './moogBass.js'
import { neonLead } from './neonLead.js'
import { prophetBrass } from './prophetBrass.js'
import { pwmFlute } from './pwmFlute.js'
import { reeseDark } from './reeseDark.js'
import { EFFECT_NOTES, riserFx } from './riserFx.js'
import { rollingSaw } from './rollingSaw.js'
import { sh101Bass } from './sh101Bass.js'
import { simmonsHex } from './simmonsHex.js'
import { slapBass } from './slapBass.js'
import { subDrone } from './subDrone.js'
import { syncScream } from './syncScream.js'
import { tr808 } from './tr808.js'
import { tr909 } from './tr909.js'
import { trancePluck } from './trancePluck.js'
import type {
  DrumProfile,
  EffectsProfile,
  Profile,
  SynthProfile,
} from './types.js'
import { warmPad } from './warmPad.js'

export * from '../engineBudget.js'
export * from '../knobs.js'
export * from '../platforms.js'
export { EFFECT_NOTES, type EffectVoice, riserFx } from './riserFx.js'
export type * from './types.js'

/** Every synth by its name. */
export const SYNTHS = {
  'rolling-saw': rollingSaw,
  'warm-pad': warmPad,
  'glass-pad': glassPad,
  'juno-poly': junoPoly,
  'prophet-brass': prophetBrass,
  'dx7-ep': dx7Ep,
  'glass-pluck': glassPluck,
  'neon-lead': neonLead,
  'sync-scream': syncScream,
  'pwm-flute': pwmFlute,
  'sub-drone': subDrone,
  'modular-arp': modularArp,
  'trance-pluck': trancePluck,
  'fm-marimba': fmMarimba,
  'chip-pulse': chipPulse,
  'analog-harp': analogHarp,
  'analog-brass': analogBrass,
  'cs80-sweep': cs80Sweep,
  'cinema-strings': cinemaStrings,
  'hybrid-strings': hybridStrings,
  'fm-bass': fmBass,
  'fm-glass-lead': fmGlassLead,
  'formant-vox': formantVox,
  'moog-bass': moogBass,
  'sh101-bass': sh101Bass,
  'acid-303': acid303,
  'reese-dark': reeseDark,
  'slap-bass': slapBass,
  'dream-bell': dreamBell,
} as const satisfies Record<string, SynthProfile>

/** Every drum machine by its name. */
export const DRUM_MACHINES = {
  'gated-80s': gated80s,
  'cinema-drums': cinemaDrums,
  linndrum,
  'tr-808': tr808,
  'tr-909': tr909,
  'simmons-hex': simmonsHex,
  'industrial-forge': industrialForge,
} as const satisfies Record<string, DrumProfile>

/** Every cinematic transition FX rack by its name. */
export const EFFECTS = {
  'riser-fx': riserFx,
} as const satisfies Record<string, EffectsProfile>

/** Every profile by its name. */
export const PROFILES = { ...SYNTHS, ...DRUM_MACHINES, ...EFFECTS }

export type SynthName = keyof typeof SYNTHS
export type DrumMachineName = keyof typeof DRUM_MACHINES
export type EffectsName = keyof typeof EFFECTS
export type ProfileName = keyof typeof PROFILES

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

/** Single-source-of-truth metadata descriptor for a studio synth profile. */
export interface InstrumentDescriptor {
  readonly name: SynthName
  readonly role: SynthPartRole
  readonly castPools: readonly SynthPartRole[]
  readonly wasmCore: WasmCoreHint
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
}

const poolForRole = (role: SynthPartRole): readonly SynthName[] =>
  (Object.values(INSTRUMENT_CATALOG) as readonly InstrumentDescriptor[])
    .filter((entry) => entry.castPools.includes(role))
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

export const isDrumMachine = (name: ProfileName): name is DrumMachineName =>
  Object.hasOwn(DRUM_MACHINES, name)

export const isEffects = (name: string): name is EffectsName =>
  Object.hasOwn(EFFECTS, name)

const DRUMS = new Set<number>(Object.values(DRUM_NOTES))
const FX_NOTES = new Set<number>(Object.values(EFFECT_NOTES))

/** Whether an instrument makes a sound for a MIDI note. */
export const canPlay = ({ kind, range }: Profile, note: number): boolean =>
  note >= range[0] &&
  note <= range[1] &&
  (kind === 'synth' ||
    (kind === 'drums' ? DRUMS.has(note) : FX_NOTES.has(note)))
