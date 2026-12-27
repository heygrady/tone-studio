/**
 * What the instruments sound like, as plain data. This entry does not load
 * Tone.js, so a list or a check can use it.
 *
 * @packageDocumentation
 */

import { DRUM_NOTES } from '@heygrady/tone-midi'
import { analogBrass } from './analogBrass.js'
import { cinemaDrums } from './cinemaDrums.js'
import { cinemaStrings } from './cinemaStrings.js'
import { dreamBell } from './dreamBell.js'
import { fmBass } from './fmBass.js'
import { gated80s } from './gated80s.js'
import { glassPluck } from './glassPluck.js'
import { modularArp } from './modularArp.js'
import { neonLead } from './neonLead.js'
import { rollingSaw } from './rollingSaw.js'
import { subDrone } from './subDrone.js'
import type { DrumProfile, Profile, SynthProfile } from './types.js'
import { warmPad } from './warmPad.js'

export * from '../knobs.js'
export type * from './types.js'

/** Every synth by its name. */
export const SYNTHS = {
  'rolling-saw': rollingSaw,
  'warm-pad': warmPad,
  'glass-pluck': glassPluck,
  'neon-lead': neonLead,
  'sub-drone': subDrone,
  'modular-arp': modularArp,
  'analog-brass': analogBrass,
  'cinema-strings': cinemaStrings,
  'fm-bass': fmBass,
  'dream-bell': dreamBell,
} as const satisfies Record<string, SynthProfile>

/** Every drum machine by its name. */
export const DRUM_MACHINES = {
  'gated-80s': gated80s,
  'cinema-drums': cinemaDrums,
} as const satisfies Record<string, DrumProfile>

/** Every profile by its name. */
export const PROFILES = { ...SYNTHS, ...DRUM_MACHINES }

export type SynthName = keyof typeof SYNTHS
export type DrumMachineName = keyof typeof DRUM_MACHINES
export type ProfileName = keyof typeof PROFILES

export const isDrumMachine = (name: ProfileName): name is DrumMachineName =>
  Object.hasOwn(DRUM_MACHINES, name)

const DRUMS = new Set<number>(Object.values(DRUM_NOTES))

/** Whether an instrument makes a sound for a MIDI note. */
export const canPlay = ({ kind, range }: Profile, note: number): boolean =>
  note >= range[0] && note <= range[1] && (kind === 'synth' || DRUMS.has(note))
