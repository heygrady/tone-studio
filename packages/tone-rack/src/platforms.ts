import {
  DEFAULT_WEB_AUDIO_BUDGET,
  type EnsembleMode,
  type ResolvedVoicePlan,
  resolveVoiceBudget,
  type SoundEngineBudget,
} from './engineBudget.js'

/** Synth delivery engine tiers ordered from zero-setup Web Audio to WASM AudioWorklet. */
export const ENGINE_TIERS = [
  'web-audio-graph',
  'multisample-baked',
  'wasm-va-supersaw',
  'wasm-fm-dx',
] as const

export type EngineTier = (typeof ENGINE_TIERS)[number]

/** Voice allocation / stealing policy authentic to each hardware synth architecture. */
export type VoiceStealingPolicy =
  | 'oldest-released'
  | 'oldest-active'
  | 'quietest-active'
  | 'last-note'

/** Classic hardware synth platform constraint & sonic trade-off profile. */
export interface SynthPlatform {
  readonly name: SynthPlatformName
  readonly label: string
  readonly era: string
  readonly description: string
  readonly bestFor: readonly string[]
  readonly preferredTier: EngineTier
  readonly budget: SoundEngineBudget
  readonly voiceStealing: VoiceStealingPolicy
  readonly defaultEnsemble?: EnsembleMode | undefined
  /** Native hardware polyphony before engine delivery constraints. */
  readonly nativeVoices: number
  /** Native oscillators/operators per voice before engine delivery constraints. */
  readonly nativeOscillatorsPerVoice: number
}

/** Canonical list of the 10 iconic classic synth platforms. */
export const SYNTH_PLATFORM_NAMES = [
  'minimoog',
  'juno-60',
  'solina-74',
  'polysix',
  'prophet-5',
  'ob-xa',
  'jupiter-8',
  'cs-80',
  'jp-8000',
  'dx7',
] as const

export type SynthPlatformName = (typeof SYNTH_PLATFORM_NAMES)[number]

/** Default oscillator/node delivery ceilings per engine tier. */
export const ENGINE_TIER_BUDGETS: Readonly<
  Record<EngineTier, SoundEngineBudget>
> = {
  'web-audio-graph': DEFAULT_WEB_AUDIO_BUDGET,
  'multisample-baked': {
    maxOscillatorsPerVoice: 16,
    maxTotalOscillators: 256,
    preferEnsembleOverUnison: false,
  },
  'wasm-va-supersaw': {
    maxOscillatorsPerVoice: 16,
    maxTotalOscillators: 128,
    preferEnsembleOverUnison: false,
  },
  'wasm-fm-dx': {
    maxOscillatorsPerVoice: 6,
    maxTotalOscillators: 96,
    preferEnsembleOverUnison: false,
  },
}

/** 10 classic synth hardware platform profiles capturing real polyphony, unison, and ensemble trade-offs. */
export const SYNTH_PLATFORMS: Readonly<
  Record<SynthPlatformName, SynthPlatform>
> = {
  minimoog: {
    name: 'minimoog',
    label: 'Minimoog Model D',
    era: '1970',
    description:
      'Monophonic 3-VCO analog monosynth with 24dB/oct transistor ladder filter for thick bass and singing leads.',
    bestFor: ['bass', 'lead'],
    preferredTier: 'web-audio-graph',
    budget: {
      maxOscillatorsPerVoice: 3,
      maxTotalOscillators: 3,
      preferEnsembleOverUnison: false,
    },
    voiceStealing: 'last-note',
    nativeVoices: 1,
    nativeOscillatorsPerVoice: 3,
  },
  'juno-60': {
    name: 'juno-60',
    label: 'Roland Juno-60',
    era: '1982',
    description:
      '6-voice single-DCO analog polysynth with sub oscillator, IR3109 24dB LP filter, and signature stereo BBD chorus.',
    bestFor: ['pad', 'chords', 'arp'],
    preferredTier: 'web-audio-graph',
    budget: {
      maxOscillatorsPerVoice: 2,
      maxTotalOscillators: 12,
      preferEnsembleOverUnison: true,
    },
    voiceStealing: 'oldest-released',
    defaultEnsemble: 'juno',
    nativeVoices: 6,
    nativeOscillatorsPerVoice: 1,
  },
  'solina-74': {
    name: 'solina-74',
    label: 'ARP / Eminent Solina',
    era: '1974',
    description:
      'Paraphonic divide-down string ensemble defined by its lush tri-phase 120° BBD chorus/vibrato modulation.',
    bestFor: ['strings', 'pad'],
    preferredTier: 'web-audio-graph',
    budget: {
      maxOscillatorsPerVoice: 1,
      maxTotalOscillators: 12,
      preferEnsembleOverUnison: true,
    },
    voiceStealing: 'oldest-released',
    defaultEnsemble: 'solina',
    nativeVoices: 8,
    nativeOscillatorsPerVoice: 1,
  },
  polysix: {
    name: 'polysix',
    label: 'Korg Polysix',
    era: '1981',
    description:
      'Warm 6-voice single-VCO analog polysynth with SSM2044 filter and built-in ensemble/chorus depth.',
    bestFor: ['pad', 'chords', 'bass'],
    preferredTier: 'web-audio-graph',
    budget: {
      maxOscillatorsPerVoice: 2,
      maxTotalOscillators: 12,
      preferEnsembleOverUnison: true,
    },
    voiceStealing: 'oldest-released',
    defaultEnsemble: 'juno',
    nativeVoices: 6,
    nativeOscillatorsPerVoice: 1,
  },
  'prophet-5': {
    name: 'prophet-5',
    label: 'Sequential Prophet-5',
    era: '1978',
    description:
      '5-voice dual-VCO polysynth with focused, punchy raw analog detune and zero onboard chorus.',
    bestFor: ['chords', 'brass', 'lead'],
    preferredTier: 'web-audio-graph',
    budget: {
      maxOscillatorsPerVoice: 2,
      maxTotalOscillators: 10,
      preferEnsembleOverUnison: false,
    },
    voiceStealing: 'oldest-active',
    nativeVoices: 5,
    nativeOscillatorsPerVoice: 2,
  },
  'ob-xa': {
    name: 'ob-xa',
    label: 'Oberheim OB-Xa',
    era: '1980',
    description:
      '8-voice dual-VCO stereo-panned analog powerhouse known for wide brassy synthwave stabs and anthems.',
    bestFor: ['brass', 'chords', 'lead'],
    preferredTier: 'web-audio-graph',
    budget: {
      maxOscillatorsPerVoice: 2,
      maxTotalOscillators: 16,
      preferEnsembleOverUnison: true,
    },
    voiceStealing: 'oldest-released',
    nativeVoices: 8,
    nativeOscillatorsPerVoice: 2,
  },
  'jupiter-8': {
    name: 'jupiter-8',
    label: 'Roland Jupiter-8',
    era: '1981',
    description:
      'Flagship 8-voice dual-VCO hi-fi polysynth with crisp modulation, cross-mod, and balanced wide polyphony.',
    bestFor: ['pad', 'brass', 'chords', 'arp'],
    preferredTier: 'web-audio-graph',
    budget: {
      maxOscillatorsPerVoice: 2,
      maxTotalOscillators: 16,
      preferEnsembleOverUnison: true,
    },
    voiceStealing: 'oldest-released',
    nativeVoices: 8,
    nativeOscillatorsPerVoice: 2,
  },
  'cs-80': {
    name: 'cs-80',
    label: 'Yamaha CS-80',
    era: '1977',
    description:
      'Expressive 8-voice dual-layer cinematic synthesizer for sweeping noir brass and evolving pads; uses Juno ensemble fallback on Web Audio.',
    bestFor: ['pad', 'brass', 'strings', 'lead'],
    preferredTier: 'multisample-baked',
    budget: {
      maxOscillatorsPerVoice: 2,
      maxTotalOscillators: 16,
      preferEnsembleOverUnison: true,
    },
    voiceStealing: 'quietest-active',
    defaultEnsemble: 'juno',
    nativeVoices: 8,
    nativeOscillatorsPerVoice: 2,
  },
  'jp-8000': {
    name: 'jp-8000',
    label: 'Roland JP-8000',
    era: '1996',
    description:
      '8-voice DSP SuperSaw synth running 7 detuned oscillators per voice; degrades gracefully to stereo ensemble on Web Audio graphs.',
    bestFor: ['lead', 'pad', 'supersaw'],
    preferredTier: 'wasm-va-supersaw',
    budget: {
      maxOscillatorsPerVoice: 7,
      maxTotalOscillators: 56,
      preferEnsembleOverUnison: true,
    },
    voiceStealing: 'oldest-released',
    defaultEnsemble: 'solina',
    nativeVoices: 8,
    nativeOscillatorsPerVoice: 7,
  },
  dx7: {
    name: 'dx7',
    label: 'Yamaha DX7',
    era: '1983',
    description:
      '16-voice 6-operator digital FM icon delivering crystalline bells, electric pianos, and tight percussive FM bass.',
    bestFor: ['bell', 'pluck', 'bass'],
    preferredTier: 'wasm-fm-dx',
    budget: {
      maxOscillatorsPerVoice: 6,
      maxTotalOscillators: 96,
      preferEnsembleOverUnison: false,
    },
    voiceStealing: 'quietest-active',
    nativeVoices: 16,
    nativeOscillatorsPerVoice: 6,
  },
}

/**
 * Resolve a classic synth platform's voice/oscillator plan against a target
 * delivery engine tier (defaulting to the platform's `preferredTier`).
 *
 * When a demanding platform (e.g. `jp-8000` 8×7 SuperSaw) runs on a constrained
 * tier (`'web-audio-graph'`), oscillators clamp cleanly to the tier ceiling and
 * the platform's `defaultEnsemble` keeps the sound lush and wide.
 */
export function resolvePlatformBudget(
  platformName: SynthPlatformName,
  tier?: EngineTier
): {
  readonly platform: SynthPlatform
  readonly tier: EngineTier
  readonly budget: SoundEngineBudget
  readonly plan: ResolvedVoicePlan
} {
  const platform = SYNTH_PLATFORMS[platformName]
  const activeTier: EngineTier = tier ?? platform.preferredTier
  const tierBudget = ENGINE_TIER_BUDGETS[activeTier]

  const effectiveBudget: SoundEngineBudget = {
    maxOscillatorsPerVoice: Math.min(
      platform.budget.maxOscillatorsPerVoice,
      tierBudget.maxOscillatorsPerVoice
    ),
    maxTotalOscillators: Math.min(
      platform.budget.maxTotalOscillators,
      tierBudget.maxTotalOscillators
    ),
    preferEnsembleOverUnison:
      platform.budget.preferEnsembleOverUnison ||
      tierBudget.preferEnsembleOverUnison,
  }

  const plan = resolveVoiceBudget(
    {
      voices: platform.nativeVoices,
      copies: platform.nativeOscillatorsPerVoice,
      ...(platform.defaultEnsemble !== undefined && {
        ensemble: platform.defaultEnsemble,
      }),
    },
    effectiveBudget
  )

  return {
    platform,
    tier: activeTier,
    budget: effectiveBudget,
    plan,
  }
}
