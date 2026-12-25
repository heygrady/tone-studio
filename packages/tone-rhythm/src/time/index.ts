/**
 * Time module for rhythm generation.
 *
 * Provides BBS (Bars-Beats-Steps) format utilities and phrase/fill detection.
 *
 * @packageDocumentation
 */

export {
  bbsToStep,
  DEFAULT_STEPS_PER_BAR,
  formatBBS,
  parseBBS,
  STEPS_PER_BEAT,
  stepToBBS,
} from './bbs.js'
export {
  DEFAULT_PHRASE_LENGTH,
  FILL_WINDOW_START,
  FILL_WINDOW_STEPS,
  getBarWithinPhrase,
  getFillDensity,
  getFillWindowSteps,
  getPhraseNumber,
  isFillWindow,
  isPhraseEndBar,
  isPhraseStartBar,
  shouldPlayFill,
} from './phrases.js'
export type { BBSPosition, FillDensity } from './types.js'
