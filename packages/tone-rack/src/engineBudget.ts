/** Stereo BBD ensemble modulation character. */
export type EnsembleMode = 'juno' | 'solina'

/** Musical voice/unison intent declared by a synth patch profile. */
export interface VoiceIntent {
  readonly voices: number
  readonly copies: number
  readonly ensemble?: EnsembleMode | undefined
}

/** Delivery constraints enforced by a synthesis engine. */
export interface SoundEngineBudget {
  readonly maxOscillatorsPerVoice: number
  readonly maxTotalOscillators: number
  readonly preferEnsembleOverUnison: boolean
}

/** Resolved voice/unison allocation guaranteed to satisfy an engine budget. */
export interface ResolvedVoicePlan {
  readonly voices: number
  readonly copies: number
  readonly ensemble?: EnsembleMode | undefined
  readonly totalOscillators: number
  readonly clamped: boolean
}

/** Default safe Web Audio graph budget per synth instrument. */
export const DEFAULT_WEB_AUDIO_BUDGET: SoundEngineBudget = {
  maxOscillatorsPerVoice: 3,
  maxTotalOscillators: 16,
  preferEnsembleOverUnison: true,
}

function safePositiveInt(value: number, fallback: number): number {
  if (!Number.isFinite(value) || value < 1) return fallback
  return Math.max(1, Math.floor(value))
}

/**
 * Resolve a patch's voice/unison intent against a sound engine's hard
 * oscillator budget.
 *
 * Extreme intents (e.g. `copies: 1_000_000` or `voices: 16, copies: 7`) are
 * gracefully clamped within budget, and `'juno'` BBD ensemble is enabled
 * automatically when `preferEnsembleOverUnison` is true and unison was clamped.
 */
export function resolveVoiceBudget(
  intent: VoiceIntent,
  budget: SoundEngineBudget = DEFAULT_WEB_AUDIO_BUDGET
): ResolvedVoicePlan {
  const requestedVoices = safePositiveInt(intent.voices, 1)
  const requestedCopies = safePositiveInt(intent.copies, 1)
  const maxPerVoice = safePositiveInt(budget.maxOscillatorsPerVoice, 1)
  const maxTotal = safePositiveInt(budget.maxTotalOscillators, 1)

  let copies = Math.min(requestedCopies, maxPerVoice, maxTotal)
  let voices = Math.min(
    requestedVoices,
    Math.max(1, Math.floor(maxTotal / copies))
  )

  while (voices * copies > maxTotal && copies > 1) {
    copies -= 1
    voices = Math.min(
      requestedVoices,
      Math.max(1, Math.floor(maxTotal / copies))
    )
  }

  const clamped = voices < requestedVoices || copies < requestedCopies
  const ensemble: EnsembleMode | undefined =
    intent.ensemble !== undefined
      ? intent.ensemble
      : budget.preferEnsembleOverUnison && copies < requestedCopies
        ? 'juno'
        : undefined

  return {
    voices,
    copies,
    ...(ensemble !== undefined && { ensemble }),
    totalOscillators: voices * copies,
    clamped,
  }
}
