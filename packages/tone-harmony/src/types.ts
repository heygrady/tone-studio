/**
 * Shared types re-exported from all domains.
 *
 * This file provides a convenient single import point for all type definitions
 * used throughout the tone-harmony package.
 */

// Chord types
export type {
  ChordAlteration,
  ChordExtension,
  ChordQuality,
  ExtendedQuality,
  VoicingType,
} from './chords'
// Melody types
export type {
  EndingTarget,
  MelodyChordQuality,
  PitchSpace,
  StabilityLevel,
} from './melody'
// Pitch types
export type { Accidental, NoteLetter } from './pitch'
// Progression types
// Phrase types
export type {
  ChordMarkovConfig,
  ChordNumeral,
  ChordTransitionMatrix,
  CompositionMacros,
  HarmonicPhraseEntry,
  PhraseSearchOptions,
} from './progression'
// Scale types
export type { ScaleFlavor, ScaleName } from './scales'
// TIV types
export type {
  Complex,
  HarmonicFeatures,
  PitchClassSet,
  TonalIntervalVector,
} from './tiv'
// Voice leading types
export type {
  NoteRange,
  VoiceLeadingConfig,
  VoiceLeadingResult,
  VoiceLeadingState,
} from './voiceLead'
