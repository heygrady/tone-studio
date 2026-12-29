/**
 * What the instruments sound like, as plain data. This entry does not load
 * Tone.js, so a list or a check can use it.
 *
 * @packageDocumentation
 */

export {
  DEFAULT_WEB_AUDIO_BUDGET,
  type EnsembleMode,
  type ResolvedVoicePlan,
  resolveVoiceBudget,
  type SoundEngineBudget,
  type VoiceIntent,
} from '../engineBudget.js'
export { type Knob, KNOBS, type Knobs, PLAIN_KNOBS } from '../knobs.js'
export {
  ENGINE_TIER_BUDGETS,
  ENGINE_TIERS,
  type EngineTier,
  resolvePlatformBudget,
  SYNTH_PLATFORM_NAMES,
  SYNTH_PLATFORMS,
  type SynthPlatform,
  type SynthPlatformName,
  type VoiceStealingPolicy,
} from '../platforms.js'
export {
  CAST_POOLS,
  INSTRUMENT_CATALOG,
  type InstrumentDescriptor,
  type InstrumentPartRole,
  type SynthPartRole,
  type WasmCoreHint,
} from './catalog.js'
export {
  canPlay,
  DRUM_MACHINES,
  type DrumMachineName,
  EFFECT_NAMES,
  EFFECTS,
  type EffectsName,
  isDrumMachine,
  isEffects,
  PROFILES,
  type ProfileName,
  SYNTHS,
  type SynthName,
} from './registry.js'
export {
  discoSweep,
  EFFECT_NOTES,
  type EffectVoice,
  progWash,
  riserFx,
} from './riserFx.js'
export type {
  Drum,
  DrumLayer,
  DrumProfile,
  EffectsCharacter,
  EffectsProfile,
  Envelope,
  Profile,
  SynthProfile,
} from './types.js'
