/**
 * Pure dual-deck DJ mixer state machine (`PLAYING_A -> CUED_B -> CROSSFADING -> PLAYING_B`
 * and symmetric `B -> A`), synchronized to a shared `Clock` bar timeline.
 *
 * Zero Tone.js / Web Audio dependencies so it can be driven identically in
 * live SolidJS playback, headless DJ controllers, and offline scoring.
 *
 * @packageDocumentation
 */

import {
  computeDeckTransition,
  type DeckState,
  DEFAULT_DECK_STATE,
  type DjTransitionTrick,
  type DualDeckMixState,
} from './choreography.js'

/** Identifier for one of the two permanent mixer decks. */
export type DeckId = 'A' | 'B'

/** Lifecycle state of the dual-deck DJ mixer. */
export type DeckMixerPhase =
  | 'PLAYING_A'
  | 'CUED_B'
  | 'CROSSFADING_TO_B'
  | 'PLAYING_B'
  | 'CUED_A'
  | 'CROSSFADING_TO_A'

/** Scheduled or active overlap plan between the outgoing and incoming deck. */
export interface DeckCuePlan {
  readonly incomingDeck: DeckId
  readonly startBar: number
  readonly overlapBars: number
  readonly style: DjTransitionTrick
  readonly fromTempo?: number | undefined
  readonly toTempo?: number | undefined
}

/** Read-only snapshot of the dual-deck mixer at the current shared-clock bar. */
export interface DeckMixerSnapshot {
  readonly phase: DeckMixerPhase
  readonly activeDeck: DeckId
  readonly incomingDeck: DeckId | undefined
  readonly bar: number
  readonly progress: number
  readonly plan: DeckCuePlan | undefined
  readonly mix: DualDeckMixState
  readonly tempo: number | undefined
  readonly deckAActive: boolean
  readonly deckBActive: boolean
}

/** Options passed to `DeckMixerController.cue()`. */
export interface DeckMixerCueOptions {
  /** Shared-clock bar where the overlap begins (e.g. `trackStartBar + mixOutStartBar`). */
  readonly startBar: number
  /** Overlap duration in bars (clamped to `[1, 16]`, default `4`). */
  readonly overlapBars?: number | undefined
  /** Transition choreography trick (default `'bass-swap'`). */
  readonly style?: DjTransitionTrick | undefined
  /** Optional outgoing deck tempo (BPM) for smooth cosine tempo glide. */
  readonly fromTempo?: number | undefined
  /** Optional incoming deck tempo (BPM) for smooth cosine tempo glide. */
  readonly toTempo?: number | undefined
}

/** Options for `createDeckMixer()`. */
export interface CreateDeckMixerOptions {
  readonly initialDeck?: DeckId | undefined
  readonly initialBar?: number | undefined
  readonly initialTempo?: number | undefined
}

/** Imperative dual-deck state machine synchronized to a shared `Clock`. */
export interface DeckMixerController {
  readonly cue: (options: DeckMixerCueOptions) => DeckMixerSnapshot
  readonly advance: (bar: number) => DeckMixerSnapshot
  readonly commit: (bar?: number) => DeckMixerSnapshot
  readonly cancelCue: () => DeckMixerSnapshot
  readonly snapshot: () => DeckMixerSnapshot
}

/** Muted, full-band, filter-bypassed deck state for an idle deck. */
export const SILENT_DECK_STATE: DeckState = {
  gain: 0,
  low: 1,
  mid: 1,
  high: 1,
  colorFilter: 0,
}

const DEFAULT_OVERLAP_BARS = 4

const clamp = (value: number, min: number, max: number): number => {
  if (!Number.isFinite(value)) return min
  return Math.min(max, Math.max(min, value))
}

const otherDeck = (deck: DeckId): DeckId => (deck === 'A' ? 'B' : 'A')

function cosineGlide(from: number, to: number, progress: number): number {
  const p = clamp(progress, 0, 1)
  return from + (to - from) * 0.5 * (1 - Math.cos(Math.PI * p))
}

/**
 * Resolve the shared-clock bar where an outgoing track should begin mixing out,
 * honoring `ArrangementCueSheet.mixOutStartBar` when present and never
 * scheduling in the past.
 */
export function resolveMixOutStartBar(options: {
  readonly trackStartBar: number
  readonly currentBar: number
  readonly fallbackBars: number
  readonly overlapBars?: number | undefined
  readonly mixOutStartBar?: number | undefined
}): number {
  const overlap = clamp(
    Math.round(options.overlapBars ?? DEFAULT_OVERLAP_BARS),
    1,
    16
  )
  const relativeStart =
    options.mixOutStartBar !== undefined &&
    Number.isFinite(options.mixOutStartBar) &&
    options.mixOutStartBar >= 4
      ? Math.round(options.mixOutStartBar)
      : Math.max(4, Math.round(options.fallbackBars) - overlap)
  const naturalStart = Math.max(0, options.trackStartBar) + relativeStart
  const earliest = Math.max(0, Math.ceil(options.currentBar))
  return Math.max(earliest, naturalStart)
}

/**
 * Create a pure dual-deck mixer state machine managing
 * `PLAYING_A -> CUED_B -> CROSSFADING_TO_B -> PLAYING_B` (and symmetric `B -> A`)
 * with equal-power + isolator choreography and cosine tempo glide.
 */
export function createDeckMixer(
  options: CreateDeckMixerOptions = {}
): DeckMixerController {
  let activeDeck: DeckId = options.initialDeck ?? 'A'
  let phase: DeckMixerPhase = activeDeck === 'A' ? 'PLAYING_A' : 'PLAYING_B'
  let currentBar = Math.max(0, options.initialBar ?? 0)
  let currentTempo = options.initialTempo
  let plan: DeckCuePlan | undefined
  let progress = 0

  const computeMix = (): DualDeckMixState => {
    if (phase === 'CROSSFADING_TO_B' && plan !== undefined) {
      return computeDeckTransition(plan.style, progress)
    }
    if (phase === 'CROSSFADING_TO_A' && plan !== undefined) {
      const tx = computeDeckTransition(plan.style, progress)
      return { deckA: tx.deckB, deckB: tx.deckA }
    }
    if (activeDeck === 'A') {
      return { deckA: DEFAULT_DECK_STATE, deckB: SILENT_DECK_STATE }
    }
    return { deckA: SILENT_DECK_STATE, deckB: DEFAULT_DECK_STATE }
  }

  const computeTempo = (): number | undefined => {
    if (
      (phase === 'CROSSFADING_TO_B' || phase === 'CROSSFADING_TO_A') &&
      plan?.fromTempo !== undefined &&
      plan.toTempo !== undefined
    ) {
      return cosineGlide(plan.fromTempo, plan.toTempo, progress)
    }
    return currentTempo
  }

  const buildSnapshot = (): DeckMixerSnapshot => {
    const crossfading =
      phase === 'CROSSFADING_TO_B' || phase === 'CROSSFADING_TO_A'
    return {
      phase,
      activeDeck,
      incomingDeck: plan?.incomingDeck,
      bar: currentBar,
      progress: crossfading ? progress : 0,
      plan,
      mix: computeMix(),
      tempo: computeTempo(),
      deckAActive: activeDeck === 'A' || crossfading,
      deckBActive: activeDeck === 'B' || crossfading,
    }
  }

  const completeTransition = (): void => {
    if (plan === undefined) return
    activeDeck = plan.incomingDeck
    if (plan.toTempo !== undefined) {
      currentTempo = plan.toTempo
    }
    phase = activeDeck === 'A' ? 'PLAYING_A' : 'PLAYING_B'
    plan = undefined
    progress = 0
  }

  const syncToBar = (bar: number): void => {
    currentBar = Math.max(0, bar)
    if (plan === undefined) return

    const endBar = plan.startBar + plan.overlapBars
    if (currentBar >= endBar) {
      completeTransition()
      return
    }
    if (currentBar >= plan.startBar) {
      phase =
        plan.incomingDeck === 'B' ? 'CROSSFADING_TO_B' : 'CROSSFADING_TO_A'
      progress = clamp((currentBar - plan.startBar) / plan.overlapBars, 0, 1)
    } else {
      phase = plan.incomingDeck === 'B' ? 'CUED_B' : 'CUED_A'
      progress = 0
    }
  }

  return {
    cue(cueOptions) {
      // If a crossfade is already mid-flight, finish it before cueing the next deck.
      if (phase === 'CROSSFADING_TO_B' || phase === 'CROSSFADING_TO_A') {
        completeTransition()
      }
      const incomingDeck = otherDeck(activeDeck)
      const overlapBars = clamp(
        Math.round(cueOptions.overlapBars ?? DEFAULT_OVERLAP_BARS),
        1,
        16
      )
      const startBar = Math.max(0, cueOptions.startBar)
      const fromTempo = cueOptions.fromTempo ?? currentTempo
      plan = {
        incomingDeck,
        startBar,
        overlapBars,
        style: cueOptions.style ?? 'bass-swap',
        ...(fromTempo !== undefined && { fromTempo }),
        ...(cueOptions.toTempo !== undefined && {
          toTempo: cueOptions.toTempo,
        }),
      }
      phase = incomingDeck === 'B' ? 'CUED_B' : 'CUED_A'
      progress = 0
      return buildSnapshot()
    },

    advance(bar) {
      syncToBar(bar)
      return buildSnapshot()
    },

    commit(bar) {
      if (bar !== undefined) currentBar = Math.max(0, bar)
      if (plan !== undefined) {
        completeTransition()
      } else {
        activeDeck = otherDeck(activeDeck)
        phase = activeDeck === 'A' ? 'PLAYING_A' : 'PLAYING_B'
      }
      return buildSnapshot()
    },

    cancelCue() {
      if (phase === 'CUED_B' || phase === 'CUED_A') {
        plan = undefined
        progress = 0
        phase = activeDeck === 'A' ? 'PLAYING_A' : 'PLAYING_B'
      }
      return buildSnapshot()
    },

    snapshot: buildSnapshot,
  }
}
