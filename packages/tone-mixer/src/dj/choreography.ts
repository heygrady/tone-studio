/**
 * Pure DJ transition choreography curves (zero audio dependencies).
 *
 * Models Pioneer DJM-900NXS2 / Rekordbox dual-deck mixing tricks across
 * normalized transition progress `[0..1]`.
 *
 * @packageDocumentation
 */

/** Supported dual-deck DJ transition tricks. */
export type DjTransitionTrick =
  | 'bass-swap'
  | 'filter-wash'
  | 'ambient-bridge'
  | 'riser-drop'
  | 'echo-out'

/** Per-deck isolator, Color FX filter, and fader state. */
export interface DeckState {
  /** Deck level fader (`0..1`, `1` = unity). */
  readonly gain: number
  /** Low isolator band (`0..1`, `0` = full kill, `1` = 0 dB unity). */
  readonly low: number
  /** Mid isolator band (`0..1`, `0` = full kill, `1` = 0 dB unity). */
  readonly mid: number
  /** High isolator band (`0..1`, `0` = full kill, `1` = 0 dB unity). */
  readonly high: number
  /** Bipolar Color FX filter (`-1..+1`: `<0` LPF, `0` bypass, `>0` HPF). */
  readonly colorFilter: number
  /** Optional echo-out throw send (`0..1`). */
  readonly echoSend?: number | undefined
}

/** Combined dual-deck mixer state for Deck A (outgoing) and Deck B (incoming). */
export interface DualDeckMixState {
  readonly deckA: DeckState
  readonly deckB: DeckState
}

/** Unity-gain, full-band, filter-bypassed deck state. */
export const DEFAULT_DECK_STATE: DeckState = {
  gain: 1,
  low: 1,
  mid: 1,
  high: 1,
  colorFilter: 0,
}

const clamp = (value: number, min: number, max: number): number => {
  if (!Number.isFinite(value)) return min
  return Math.min(max, Math.max(min, value))
}

const clamp01 = (value: number): number => clamp(value, 0, 1)

/**
 * Equal-power crossfader law mapping `crossfader ∈ [-1, +1]`
 * (`-1` = Deck A only, `0` = equal-power center, `+1` = Deck B only).
 */
export function crossfaderToDeckGains(crossfader: number): {
  readonly deckA: number
  readonly deckB: number
} {
  const t = clamp01((clamp(crossfader, -1, 1) + 1) * 0.5)
  return {
    deckA: Math.cos(t * Math.PI * 0.5),
    deckB: Math.sin(t * Math.PI * 0.5),
  }
}

/**
 * Compute Deck A & Deck B isolator, Color FX filter, and fader curves for a
 * DJ transition trick at normalized `progress ∈ [0..1]`.
 */
export function computeDeckTransition(
  style: DjTransitionTrick,
  progress: number
): DualDeckMixState {
  const p = clamp01(progress)
  const eqPowerA = Math.cos(p * Math.PI * 0.5)
  const eqPowerB = Math.sin(p * Math.PI * 0.5)

  switch (style) {
    case 'bass-swap': {
      // Crisp low-EQ kill swap around midpoint (p = 0.5) so two kicks never clash.
      const lowA = p < 0.45 ? 1 : p >= 0.5 ? 0 : (0.5 - p) / 0.05
      const lowB = p < 0.5 ? 0 : p >= 0.55 ? 1 : (p - 0.5) / 0.05
      return {
        deckA: {
          gain: eqPowerA,
          low: lowA,
          mid: 1,
          high: 1,
          colorFilter: 0,
        },
        deckB: {
          gain: eqPowerB,
          low: lowB,
          mid: 1,
          high: 1,
          colorFilter: 0,
        },
      }
    }

    case 'filter-wash': {
      return {
        deckA: {
          gain: eqPowerA,
          low: 1,
          mid: 1,
          high: 1,
          colorFilter: p * 0.85,
        },
        deckB: {
          gain: eqPowerB,
          low: 1,
          mid: 1,
          high: 1,
          colorFilter: -0.35 * (1 - p),
        },
      }
    }

    case 'ambient-bridge': {
      return {
        deckA: {
          gain: eqPowerA,
          low: 1,
          mid: 1,
          high: 1,
          colorFilter: 0,
        },
        deckB: {
          gain: eqPowerB,
          low: 1,
          mid: 1,
          high: 1,
          colorFilter: 0,
        },
      }
    }

    case 'riser-drop': {
      const drop = p >= 0.98
      const gainA = drop ? 0 : p <= 0.75 ? 1 : 1 - ((p - 0.75) / 0.23) * 0.15
      const colorA = p < 0.5 ? 0 : p >= 0.95 ? 0.85 : ((p - 0.5) / 0.45) * 0.85
      return {
        deckA: {
          gain: gainA,
          low: drop ? 0 : 1,
          mid: 1,
          high: 1,
          colorFilter: colorA,
        },
        deckB: {
          gain: drop ? 1 : 0,
          low: 1,
          mid: 1,
          high: 1,
          colorFilter: 0,
        },
      }
    }

    case 'echo-out': {
      const gainA = p <= 0.25 ? 1 : p >= 0.55 ? 0 : 1 - (p - 0.25) / 0.3
      const echoSendA =
        p < 0.15
          ? 0
          : p < 0.65
            ? ((p - 0.15) / 0.5) * 0.8
            : 0.8 * (1 - (p - 0.65) / 0.35)
      const gainB =
        p <= 0.35
          ? 0
          : p >= 0.85
            ? 1
            : Math.sin(((p - 0.35) / 0.5) * Math.PI * 0.5)
      return {
        deckA: {
          gain: gainA,
          low: 1,
          mid: 1,
          high: 1,
          colorFilter: p > 0.25 ? Math.min(0.45, (p - 0.25) * 0.9) : 0,
          echoSend: clamp01(echoSendA),
        },
        deckB: {
          gain: gainB,
          low: 1,
          mid: 1,
          high: 1,
          colorFilter: 0,
          echoSend: 0,
        },
      }
    }
  }
}
