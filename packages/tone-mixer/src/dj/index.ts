/**
 * Pioneer/Rekordbox-inspired dual-deck DJ mixer primitives.
 *
 * @packageDocumentation
 */

export {
  computeDeckTransition,
  crossfaderToDeckGains,
  type DeckState,
  DEFAULT_DECK_STATE,
  type DjTransitionTrick,
  type DualDeckMixState,
} from './choreography.js'
export { DeckIsolator, type DeckIsolatorProps } from './DeckIsolator.js'
export { DeckMixer, type DeckMixerProps } from './DeckMixer.js'
