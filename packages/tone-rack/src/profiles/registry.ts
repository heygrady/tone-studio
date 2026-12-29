import { DRUM_NOTES } from '@heygrady/tone-midi'
import { acid303 } from './acid303.js'
import { analogBrass } from './analogBrass.js'
import { analogHarp } from './analogHarp.js'
import { chipPulse } from './chipPulse.js'
import { cinemaDrums } from './cinemaDrums.js'
import { cinemaStrings } from './cinemaStrings.js'
import { cs80Sweep } from './cs80Sweep.js'
import { discoOrgan } from './discoOrgan.js'
import { dreamBell } from './dreamBell.js'
import { dx7Ep } from './dx7Ep.js'
import { electricSitar } from './electricSitar.js'
import { farfisaProg } from './farfisaProg.js'
import { fmBass } from './fmBass.js'
import { fmGlassLead } from './fmGlassLead.js'
import { fmMarimba } from './fmMarimba.js'
import { formantVox } from './formantVox.js'
import { funkClav } from './funkClav.js'
import { funkStrat } from './funkStrat.js'
import { gated80s } from './gated80s.js'
import { gilmourLead } from './gilmourLead.js'
import { glassPad } from './glassPad.js'
import { glassPluck } from './glassPluck.js'
import { hammondB3 } from './hammondB3.js'
import { hybridStrings } from './hybridStrings.js'
import { industrialForge } from './industrialForge.js'
import { junoPoly } from './junoPoly.js'
import { linndrum } from './linndrum.js'
import { modularArp } from './modularArp.js'
import { moogBass } from './moogBass.js'
import { neonLead } from './neonLead.js'
import { nylonPluck } from './nylonPluck.js'
import { pinkArpGuitar } from './pinkArpGuitar.js'
import { prophetBrass } from './prophetBrass.js'
import { pwmFlute } from './pwmFlute.js'
import { reeseDark } from './reeseDark.js'
import { rhodesSuitcase } from './rhodesSuitcase.js'
import { discoSweep, EFFECT_NOTES, progWash, riserFx } from './riserFx.js'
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
  'funk-strat': funkStrat,
  'gilmour-lead': gilmourLead,
  'pink-arp-guitar': pinkArpGuitar,
  'funk-clav': funkClav,
  'electric-sitar': electricSitar,
  'nylon-pluck': nylonPluck,
  'hammond-b3': hammondB3,
  'farfisa-prog': farfisaProg,
  'disco-organ': discoOrgan,
  'rhodes-suitcase': rhodesSuitcase,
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
  'disco-sweep': discoSweep,
  'prog-wash': progWash,
} as const satisfies Record<string, EffectsProfile>

export const EFFECT_NAMES = ['riser-fx', 'disco-sweep', 'prog-wash'] as const

/** Every profile by its name. */
export const PROFILES = { ...SYNTHS, ...DRUM_MACHINES, ...EFFECTS }

export type SynthName = keyof typeof SYNTHS
export type DrumMachineName = keyof typeof DRUM_MACHINES
export type EffectsName = keyof typeof EFFECTS
export type ProfileName = keyof typeof PROFILES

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
