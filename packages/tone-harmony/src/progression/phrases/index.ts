/**
 * Phrases module exports.
 *
 * Provides pre-curated chord progressions with feature-based selection.
 */

export * from './registry'
export * from './selection'
export * from './types'

// Phrase data - import for auto-registration
import { BALANCED_PHRASES } from './data/balanced'
import { BRIGHT_PHRASES } from './data/bright'
import { DARK_PHRASES } from './data/dark'
import { globalPhraseRegistry } from './registry'

// Auto-register phrases to global registry
globalPhraseRegistry.registerMany(BRIGHT_PHRASES)
globalPhraseRegistry.registerMany(BALANCED_PHRASES)
globalPhraseRegistry.registerMany(DARK_PHRASES)

// Export phrase data for custom use
export { BALANCED_PHRASES } from './data/balanced'
export { BRIGHT_PHRASES } from './data/bright'
export { DARK_PHRASES } from './data/dark'
